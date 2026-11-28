-- =============================================================================
-- schema.sql — Central SaaS de Beytcorp
-- Motor:    PostgreSQL 16 o superior
-- Versión:  1.0.0 (2026-11-14)
-- Uso:      ejecutar sobre una base de datos vacía (migración 0001). Los cambios
--           posteriores se versionan como migraciones; este archivo no se edita
--           después de aplicarse en cualquier entorno.
--
-- Convenciones:
--   * Identificadores en inglés, snake_case, tablas en plural.
--   * PK UUID con gen_random_uuid(). Excepciones: audit.audit_logs e
--     integration.events (BIGINT identity, orden de inserción).
--   * Montos NUMERIC(12,2). Monedas ISO 4217 (PEN, USD).
--   * Las tablas de un cliente tienen customer_id y RLS: el rol de la API del
--     portal fija `SET LOCAL app.customer_id` y no tiene BYPASSRLS.
--   * Referencias compuestas (id, customer_id) / (id, product_id) impiden que un
--     registro apunte a datos de otro cliente o de otro SaaS.
--   * Tablas append-only: audit.audit_logs, commerce.payments.
--   * Reglas de negocio BC-xx en .claude/docs/central-saas.md.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS unaccent;

-- -----------------------------------------------------------------------------
-- Esquemas
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS ref;          -- funciones de validación y utilidades
CREATE SCHEMA IF NOT EXISTS iam;          -- usuarios (staff y portal), sesiones
CREATE SCHEMA IF NOT EXISTS crm;          -- clientes (organizaciones)
CREATE SCHEMA IF NOT EXISTS catalog;      -- SaaS, features y contenido público
CREATE SCHEMA IF NOT EXISTS commerce;     -- planes, tenencias, suscripciones, pedidos y pagos
CREATE SCHEMA IF NOT EXISTS integration;  -- credenciales de los SaaS, eventos y consumo
CREATE SCHEMA IF NOT EXISTS audit;        -- bitácora

-- -----------------------------------------------------------------------------
-- Funciones de utilidad
-- -----------------------------------------------------------------------------

-- RUC peruano: 11 dígitos, prefijo válido y dígito verificador módulo 11 (BC-01).
CREATE OR REPLACE FUNCTION ref.is_valid_ruc(p_ruc TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
STRICT
AS $$
DECLARE
    v_weights INTEGER[] := ARRAY[5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    v_sum     INTEGER := 0;
    v_check   INTEGER;
BEGIN
    IF p_ruc !~ '^(10|15|16|17|20)[0-9]{9}$' THEN
        RETURN FALSE;
    END IF;
    FOR i IN 1..10 LOOP
        v_sum := v_sum + substr(p_ruc, i, 1)::INTEGER * v_weights[i];
    END LOOP;
    v_check := 11 - (v_sum % 11);
    IF v_check = 10 THEN
        v_check := 0;
    ELSIF v_check = 11 THEN
        v_check := 1;
    END IF;
    RETURN v_check = substr(p_ruc, 11, 1)::INTEGER;
END;
$$;

-- Texto para búsquedas sin tildes ni mayúsculas.
CREATE OR REPLACE FUNCTION ref.fold_search(p_text TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$ SELECT lower(public.unaccent('public.unaccent'::regdictionary, p_text)) $$;

-- updated_at automático.
CREATE OR REPLACE FUNCTION ref.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

-- Rechaza UPDATE y DELETE en tablas append-only (BC-15, BC-20).
CREATE OR REPLACE FUNCTION audit.reject_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION '% on %.% is not allowed (append-only)', TG_OP, TG_TABLE_SCHEMA, TG_TABLE_NAME
        USING ERRCODE = 'insufficient_privilege';
END;
$$;

-- -----------------------------------------------------------------------------
-- Tipos enumerados
-- -----------------------------------------------------------------------------
CREATE TYPE iam.user_role                 AS ENUM ('owner', 'customer_admin', 'customer_member');
CREATE TYPE crm.tax_id_type               AS ENUM ('ruc', 'dni', 'foreign_id');
CREATE TYPE crm.customer_status           AS ENUM ('active', 'closed');
CREATE TYPE catalog.product_status        AS ENUM ('draft', 'published', 'retired');
CREATE TYPE catalog.feature_kind          AS ENUM ('boolean', 'limit', 'quota');
CREATE TYPE commerce.billing_cycle        AS ENUM ('monthly', 'quarterly', 'semiannual', 'annual');
CREATE TYPE commerce.tenancy_status       AS ENUM ('active', 'closed');
CREATE TYPE commerce.subscription_status  AS ENUM ('active', 'scheduled', 'replaced', 'expired', 'cancelled');
CREATE TYPE commerce.subscription_change  AS ENUM ('new', 'renewal', 'upgrade', 'downgrade');
CREATE TYPE commerce.order_kind           AS ENUM ('renewal', 'upgrade', 'downgrade');
CREATE TYPE commerce.order_status         AS ENUM ('pending_payment', 'under_review', 'completed', 'cancelled', 'expired');
CREATE TYPE commerce.payment_method       AS ENUM ('cash', 'bank_transfer', 'deposit', 'card', 'yape', 'plin', 'other');
CREATE TYPE commerce.payment_source       AS ENUM ('manual', 'portal_report', 'gateway');
CREATE TYPE commerce.payment_report_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE integration.event_status      AS ENUM ('pending', 'delivered', 'failed');

-- =============================================================================
-- CRM
-- =============================================================================
CREATE TABLE crm.customers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tax_id_type     crm.tax_id_type NOT NULL,
    tax_id          VARCHAR(20) NOT NULL,
    legal_name      VARCHAR(200) NOT NULL,
    trade_name      VARCHAR(200),
    email           VARCHAR(254) NOT NULL,
    phone           VARCHAR(30),
    address         VARCHAR(300),
    country_code    CHAR(2) NOT NULL DEFAULT 'PE',
    status          crm.customer_status NOT NULL DEFAULT 'active',
    notes           VARCHAR(1000),
    closed_at       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT customers_tax_id_uq UNIQUE (tax_id_type, tax_id),
    CONSTRAINT customers_ruc_chk CHECK (tax_id_type <> 'ruc' OR ref.is_valid_ruc(tax_id)),
    CONSTRAINT customers_dni_chk CHECK (tax_id_type <> 'dni' OR tax_id ~ '^[0-9]{8}$'),
    CONSTRAINT customers_foreign_id_chk CHECK (tax_id_type <> 'foreign_id' OR tax_id ~ '^[A-Za-z0-9-]{4,20}$'),
    CONSTRAINT customers_legal_name_chk CHECK (btrim(legal_name) <> ''),
    CONSTRAINT customers_country_chk CHECK (country_code ~ '^[A-Z]{2}$'),
    CONSTRAINT customers_closed_chk CHECK ((status = 'closed') = (closed_at IS NOT NULL))
);
CREATE INDEX customers_search_idx ON crm.customers (ref.fold_search(legal_name));

-- =============================================================================
-- IAM
-- =============================================================================
CREATE TABLE iam.users (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id           UUID REFERENCES crm.customers (id) ON DELETE RESTRICT,
    email                 VARCHAR(254) NOT NULL,
    password_hash         VARCHAR(255) NOT NULL,
    full_name             VARCHAR(150) NOT NULL,
    role                  iam.user_role NOT NULL,
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password  BOOLEAN NOT NULL DEFAULT TRUE,
    password_changed_at   TIMESTAMPTZ,
    last_login_at         TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Staff sin cliente; portal con cliente (BC-02).
    CONSTRAINT users_scope_chk CHECK (
        (role = 'owner') = (customer_id IS NULL)
    ),
    CONSTRAINT users_full_name_chk CHECK (btrim(full_name) <> ''),
    CONSTRAINT users_customer_id_uq UNIQUE (customer_id, id)
);
CREATE UNIQUE INDEX users_email_uq ON iam.users (lower(email));
CREATE INDEX users_customer_idx ON iam.users (customer_id) WHERE customer_id IS NOT NULL;

CREATE TABLE iam.user_sessions (
    id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                      UUID NOT NULL REFERENCES iam.users (id) ON DELETE RESTRICT,
    customer_id                  UUID REFERENCES crm.customers (id) ON DELETE RESTRICT,
    refresh_token_hash           CHAR(64) NOT NULL,
    previous_refresh_token_hash  CHAR(64),
    expires_at                   TIMESTAMPTZ NOT NULL,
    absolute_expires_at          TIMESTAMPTZ NOT NULL,
    last_used_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at                   TIMESTAMPTZ,
    revoked_reason               VARCHAR(30),
    ip_address                   INET,
    user_agent                   VARCHAR(255),
    created_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX user_sessions_refresh_uq ON iam.user_sessions (refresh_token_hash);
CREATE INDEX user_sessions_previous_idx ON iam.user_sessions (previous_refresh_token_hash)
    WHERE previous_refresh_token_hash IS NOT NULL;
CREATE INDEX user_sessions_user_idx ON iam.user_sessions (user_id) WHERE revoked_at IS NULL;

CREATE TABLE iam.login_attempts (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(254) NOT NULL,
    ip_address    INET,
    succeeded     BOOLEAN NOT NULL,
    attempted_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_email_idx ON iam.login_attempts (email, attempted_at DESC);
CREATE INDEX login_attempts_ip_idx ON iam.login_attempts (ip_address, attempted_at DESC);

-- Idempotency-Key (mismo diseño que ferrexie, migración 0010): única por usuario y clave.
CREATE TABLE iam.idempotency_keys (
    id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID          NOT NULL REFERENCES iam.users (id) ON DELETE RESTRICT,
    -- NULL para el staff, que no pertenece a un cliente.
    customer_id      UUID          REFERENCES crm.customers (id) ON DELETE RESTRICT,
    idempotency_key  VARCHAR(100)  NOT NULL,
    request_method   VARCHAR(10)   NOT NULL,
    request_path     VARCHAR(500)  NOT NULL,
    request_hash     CHAR(64)      NOT NULL,
    response_status  SMALLINT,
    response_body    JSONB,
    completed_at     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    expires_at       TIMESTAMPTZ   NOT NULL,
    CONSTRAINT idempotency_keys_user_key_uq UNIQUE (user_id, idempotency_key),
    CONSTRAINT idempotency_keys_user_customer_fk FOREIGN KEY (customer_id, user_id)
        REFERENCES iam.users (customer_id, id) ON DELETE RESTRICT,
    CONSTRAINT idempotency_keys_key_chk CHECK (idempotency_key ~ '^[A-Za-z0-9._:-]{8,100}$'),
    CONSTRAINT idempotency_keys_method_chk CHECK (request_method IN ('POST', 'PUT', 'PATCH', 'DELETE')),
    CONSTRAINT idempotency_keys_path_chk CHECK (request_path LIKE '/%' AND char_length(btrim(request_path)) > 1),
    CONSTRAINT idempotency_keys_hash_chk CHECK (request_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT idempotency_keys_status_chk CHECK (response_status IS NULL OR response_status BETWEEN 100 AND 599),
    CONSTRAINT idempotency_keys_completed_chk CHECK ((completed_at IS NULL) = (response_status IS NULL)),
    CONSTRAINT idempotency_keys_body_chk CHECK (response_body IS NULL OR response_status IS NOT NULL),
    CONSTRAINT idempotency_keys_expiry_chk CHECK (expires_at > created_at)
);
CREATE INDEX idempotency_keys_customer_user_idx ON iam.idempotency_keys (customer_id, user_id);
CREATE INDEX idempotency_keys_expires_at_idx ON iam.idempotency_keys (expires_at);

-- Un cliente con usuarios del portal conserva un customer_admin activo (BC-02).
CREATE OR REPLACE FUNCTION iam.keep_active_customer_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.customer_id IS NULL OR OLD.role <> 'customer_admin' OR NOT OLD.is_active THEN
        RETURN NEW;
    END IF;
    IF NEW.role = 'customer_admin' AND NEW.is_active THEN
        RETURN NEW;
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('customer_users:' || OLD.customer_id::TEXT, 0));
    IF NOT EXISTS (
        SELECT 1 FROM iam.users
        WHERE customer_id = OLD.customer_id AND role = 'customer_admin' AND is_active
          AND id <> OLD.id
    ) THEN
        RAISE EXCEPTION 'customer % must keep an active customer_admin', OLD.customer_id
            USING ERRCODE = 'check_violation', CONSTRAINT = 'users_active_customer_admin_chk';
    END IF;
    RETURN NEW;
END;
$$;

-- Desactivar un usuario revoca sus sesiones.
CREATE OR REPLACE FUNCTION iam.revoke_sessions_on_deactivation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.is_active AND NOT NEW.is_active THEN
        UPDATE iam.user_sessions
        SET revoked_at = now(), revoked_reason = 'user_deactivated'
        WHERE user_id = NEW.id AND revoked_at IS NULL;
    END IF;
    RETURN NEW;
END;
$$;

-- =============================================================================
-- CATÁLOGO DE SAAS
-- =============================================================================
CREATE TABLE catalog.products (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                   VARCHAR(40) NOT NULL,
    name                   VARCHAR(100) NOT NULL,
    tagline                VARCHAR(200),
    description            VARCHAR(2000),
    sector_label           VARCHAR(40),
    accent                 VARCHAR(20) NOT NULL DEFAULT 'primary',
    app_url                VARCHAR(300),
    required_tax_id_type   crm.tax_id_type,
    status                 catalog.product_status NOT NULL DEFAULT 'draft',
    sort_order             SMALLINT NOT NULL DEFAULT 0,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT products_code_uq UNIQUE (code),
    CONSTRAINT products_code_chk CHECK (code ~ '^[a-z][a-z0-9-]{1,39}$'),
    CONSTRAINT products_name_chk CHECK (btrim(name) <> ''),
    CONSTRAINT products_accent_chk CHECK (accent IN ('primary', 'cyan', 'emerald', 'amber', 'violet')),
    CONSTRAINT products_app_url_chk CHECK (app_url IS NULL OR app_url ~ '^https?://')
);

CREATE TABLE catalog.features (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id    UUID NOT NULL REFERENCES catalog.products (id) ON DELETE CASCADE,
    code          VARCHAR(50) NOT NULL,
    name          VARCHAR(100) NOT NULL,
    description   VARCHAR(300),
    kind          catalog.feature_kind NOT NULL,
    unit          VARCHAR(40),
    is_public     BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order    SMALLINT NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT features_code_uq UNIQUE (product_id, code),
    CONSTRAINT features_id_product_uq UNIQUE (id, product_id),
    CONSTRAINT features_code_chk CHECK (code ~ '^[a-z][a-z0-9_]{1,49}$'),
    CONSTRAINT features_name_chk CHECK (btrim(name) <> '')
);

-- Módulos o beneficios que se muestran en la landing.
CREATE TABLE catalog.product_highlights (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id    UUID NOT NULL REFERENCES catalog.products (id) ON DELETE CASCADE,
    title         VARCHAR(80) NOT NULL,
    description   VARCHAR(200) NOT NULL,
    icon          VARCHAR(40) NOT NULL,
    sort_order    SMALLINT NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT product_highlights_icon_chk CHECK (icon ~ '^[a-z0-9-]{2,40}$')
);
CREATE INDEX product_highlights_product_idx ON catalog.product_highlights (product_id, sort_order);

CREATE TABLE catalog.product_screenshots (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id    UUID NOT NULL REFERENCES catalog.products (id) ON DELETE CASCADE,
    image_url     VARCHAR(500) NOT NULL,
    alt           VARCHAR(200) NOT NULL,
    caption       VARCHAR(100),
    sort_order    SMALLINT NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT product_screenshots_url_chk CHECK (image_url ~ '^(https?://|/)')  -- http:// solo para imágenes locales de desarrollo (lo valida la API)
);
CREATE INDEX product_screenshots_product_idx ON catalog.product_screenshots (product_id, sort_order);

-- El código de un SaaS no cambia (BC-03).
CREATE OR REPLACE FUNCTION catalog.reject_product_code_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.code IS DISTINCT FROM OLD.code THEN
        RAISE EXCEPTION 'product code is immutable' USING ERRCODE = 'check_violation',
            CONSTRAINT = 'products_code_immutable_chk';
    END IF;
    RETURN NEW;
END;
$$;

-- El código, el tipo y el SaaS de una feature no cambian (BC-04).
CREATE OR REPLACE FUNCTION catalog.reject_feature_identity_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.code IS DISTINCT FROM OLD.code OR NEW.kind IS DISTINCT FROM OLD.kind
        OR NEW.product_id IS DISTINCT FROM OLD.product_id THEN
        RAISE EXCEPTION 'feature code, kind and product are immutable' USING ERRCODE = 'check_violation',
            CONSTRAINT = 'features_identity_immutable_chk';
    END IF;
    RETURN NEW;
END;
$$;

-- =============================================================================
-- COMERCIAL: PLANES
-- =============================================================================
CREATE TABLE commerce.plans (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id    UUID NOT NULL REFERENCES catalog.products (id) ON DELETE RESTRICT,
    code          VARCHAR(40) NOT NULL,
    rank          SMALLINT NOT NULL,
    name          VARCHAR(100) NOT NULL,
    description   VARCHAR(500),
    currency      CHAR(3) NOT NULL DEFAULT 'PEN',
    trial_days    SMALLINT NOT NULL DEFAULT 0,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    is_public     BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT plans_code_uq UNIQUE (product_id, code),
    CONSTRAINT plans_rank_uq UNIQUE (product_id, rank),
    CONSTRAINT plans_id_product_uq UNIQUE (id, product_id),
    CONSTRAINT plans_code_chk CHECK (code ~ '^[a-z][a-z0-9_]{1,39}$'),
    CONSTRAINT plans_rank_chk CHECK (rank BETWEEN 1 AND 1000),
    CONSTRAINT plans_currency_chk CHECK (currency IN ('PEN', 'USD')),
    CONSTRAINT plans_trial_days_chk CHECK (trial_days BETWEEN 0 AND 90),
    CONSTRAINT plans_name_chk CHECK (btrim(name) <> '')
);

CREATE TABLE commerce.plan_prices (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id        UUID NOT NULL REFERENCES commerce.plans (id) ON DELETE CASCADE,
    billing_cycle  commerce.billing_cycle NOT NULL,
    price          NUMERIC(12, 2) NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT plan_prices_cycle_uq UNIQUE (plan_id, billing_cycle),
    CONSTRAINT plan_prices_id_plan_uq UNIQUE (id, plan_id),
    CONSTRAINT plan_prices_price_chk CHECK (price > 0)
);

CREATE TABLE commerce.plan_entitlements (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id       UUID NOT NULL,
    product_id    UUID NOT NULL,
    feature_id    UUID NOT NULL,
    is_enabled    BOOLEAN NOT NULL,
    limit_value   BIGINT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT plan_entitlements_feature_uq UNIQUE (plan_id, feature_id),
    CONSTRAINT plan_entitlements_plan_fk FOREIGN KEY (plan_id, product_id)
        REFERENCES commerce.plans (id, product_id) ON DELETE CASCADE,
    CONSTRAINT plan_entitlements_feature_fk FOREIGN KEY (feature_id, product_id)
        REFERENCES catalog.features (id, product_id) ON DELETE RESTRICT,
    CONSTRAINT plan_entitlements_limit_chk CHECK (limit_value IS NULL OR limit_value >= 0),
    CONSTRAINT plan_entitlements_disabled_chk CHECK (is_enabled OR limit_value IS NULL)
);

-- La configuración del plan no se edita (BC-05): precios y entitlements solo se insertan
-- (o se borran en cascada con un plan sin uso), y del plan solo cambian los datos visibles.
CREATE OR REPLACE FUNCTION commerce.reject_plan_config_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_TABLE_NAME = 'plans' THEN
        IF NEW.product_id IS DISTINCT FROM OLD.product_id OR NEW.code IS DISTINCT FROM OLD.code
            OR NEW.rank IS DISTINCT FROM OLD.rank OR NEW.currency IS DISTINCT FROM OLD.currency
            OR NEW.trial_days IS DISTINCT FROM OLD.trial_days THEN
            RAISE EXCEPTION 'plan configuration is immutable' USING ERRCODE = 'check_violation',
                CONSTRAINT = 'plans_config_immutable_chk';
        END IF;
        RETURN NEW;
    END IF;
    RAISE EXCEPTION '% of %.% is not allowed (plan configuration is immutable)',
        TG_OP, TG_TABLE_SCHEMA, TG_TABLE_NAME
        USING ERRCODE = 'check_violation', CONSTRAINT = 'plans_config_immutable_chk';
END;
$$;

-- =============================================================================
-- COMERCIAL: TENENCIAS Y SUSCRIPCIONES
-- =============================================================================
CREATE TABLE commerce.tenancies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id         UUID NOT NULL REFERENCES crm.customers (id) ON DELETE RESTRICT,
    product_id          UUID NOT NULL REFERENCES catalog.products (id) ON DELETE RESTRICT,
    status              commerce.tenancy_status NOT NULL DEFAULT 'active',
    admin_email         VARCHAR(254) NOT NULL,
    admin_name          VARCHAR(150) NOT NULL,
    license_version     BIGINT NOT NULL DEFAULT 1,
    provisioned_at      TIMESTAMPTZ,
    closed_at           TIMESTAMPTZ,
    close_reason        VARCHAR(255),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT tenancies_customer_product_uq UNIQUE (customer_id, product_id),
    CONSTRAINT tenancies_id_customer_uq UNIQUE (id, customer_id),
    CONSTRAINT tenancies_id_product_uq UNIQUE (id, product_id),
    CONSTRAINT tenancies_closed_chk CHECK ((status = 'closed') = (closed_at IS NOT NULL)),
    CONSTRAINT tenancies_license_version_chk CHECK (license_version >= 1)
);

CREATE TABLE commerce.subscriptions (
    id                         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenancy_id                 UUID NOT NULL,
    customer_id                UUID NOT NULL,
    product_id                 UUID NOT NULL,
    plan_id                    UUID NOT NULL,
    plan_price_id              UUID,
    is_trial                   BOOLEAN NOT NULL DEFAULT FALSE,
    status                     commerce.subscription_status NOT NULL,
    change_type                commerce.subscription_change NOT NULL DEFAULT 'new',
    starts_on                  DATE NOT NULL,
    ends_on                    DATE NOT NULL,
    grace_days                 SMALLINT NOT NULL DEFAULT 0,
    currency                   CHAR(3) NOT NULL,
    price                      NUMERIC(12, 2) NOT NULL,
    credit_applied             NUMERIC(12, 2) NOT NULL DEFAULT 0,
    amount_due                 NUMERIC(12, 2) NOT NULL,
    previous_subscription_id   UUID REFERENCES commerce.subscriptions (id) ON DELETE RESTRICT,
    ended_at                   TIMESTAMPTZ,
    cancel_reason              VARCHAR(255),
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT subscriptions_tenancy_fk FOREIGN KEY (tenancy_id, customer_id)
        REFERENCES commerce.tenancies (id, customer_id) ON DELETE RESTRICT,
    CONSTRAINT subscriptions_tenancy_product_fk FOREIGN KEY (tenancy_id, product_id)
        REFERENCES commerce.tenancies (id, product_id) ON DELETE RESTRICT,
    CONSTRAINT subscriptions_plan_fk FOREIGN KEY (plan_id, product_id)
        REFERENCES commerce.plans (id, product_id) ON DELETE RESTRICT,
    CONSTRAINT subscriptions_price_fk FOREIGN KEY (plan_price_id, plan_id)
        REFERENCES commerce.plan_prices (id, plan_id) ON DELETE RESTRICT,
    CONSTRAINT subscriptions_id_customer_uq UNIQUE (id, customer_id),
    CONSTRAINT subscriptions_dates_chk CHECK (ends_on >= starts_on),
    CONSTRAINT subscriptions_grace_chk CHECK (grace_days BETWEEN 0 AND 90),
    CONSTRAINT subscriptions_amounts_chk CHECK (
        price >= 0 AND credit_applied >= 0 AND amount_due = price - credit_applied AND amount_due >= 0
    ),
    -- Prueba: sin ciclo, sin cobro y sin gracia (BC-14). Pagada: con ciclo y precio.
    CONSTRAINT subscriptions_trial_chk CHECK (
        (is_trial AND plan_price_id IS NULL AND price = 0 AND grace_days = 0)
        OR (NOT is_trial AND plan_price_id IS NOT NULL AND price > 0)
    ),
    CONSTRAINT subscriptions_ended_chk CHECK (
        (status IN ('active', 'scheduled')) = (ended_at IS NULL)
    ),
    CONSTRAINT subscriptions_currency_chk CHECK (currency IN ('PEN', 'USD'))
);
-- BC-10: una activa y a lo más una programada por tenencia.
CREATE UNIQUE INDEX subscriptions_one_active_uq ON commerce.subscriptions (tenancy_id) WHERE status = 'active';
CREATE UNIQUE INDEX subscriptions_one_scheduled_uq ON commerce.subscriptions (tenancy_id) WHERE status = 'scheduled';
CREATE INDEX subscriptions_tenancy_idx ON commerce.subscriptions (tenancy_id, starts_on DESC);
CREATE INDEX subscriptions_due_idx ON commerce.subscriptions (status, ends_on) WHERE status = 'active';
CREATE INDEX subscriptions_scheduled_idx ON commerce.subscriptions (starts_on) WHERE status = 'scheduled';

-- =============================================================================
-- COMERCIAL: PEDIDOS Y PAGOS
-- =============================================================================
CREATE SEQUENCE commerce.order_number_seq;

CREATE TABLE commerce.orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    number          BIGINT NOT NULL DEFAULT nextval('commerce.order_number_seq'),
    customer_id     UUID NOT NULL,
    tenancy_id      UUID NOT NULL,
    product_id      UUID NOT NULL,
    kind            commerce.order_kind NOT NULL,
    plan_id         UUID NOT NULL,
    plan_price_id   UUID NOT NULL,
    currency        CHAR(3) NOT NULL,
    price           NUMERIC(12, 2) NOT NULL,
    credit_applied  NUMERIC(12, 2) NOT NULL DEFAULT 0,
    amount_due      NUMERIC(12, 2) NOT NULL,
    starts_on       DATE NOT NULL,
    ends_on         DATE NOT NULL,
    expires_on      DATE NOT NULL,
    status          commerce.order_status NOT NULL DEFAULT 'pending_payment',
    requested_by    UUID NOT NULL REFERENCES iam.users (id) ON DELETE RESTRICT,
    subscription_id UUID REFERENCES commerce.subscriptions (id) ON DELETE RESTRICT,
    cancel_reason   VARCHAR(255),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT orders_number_uq UNIQUE (number),
    CONSTRAINT orders_id_customer_uq UNIQUE (id, customer_id),
    CONSTRAINT orders_tenancy_fk FOREIGN KEY (tenancy_id, customer_id)
        REFERENCES commerce.tenancies (id, customer_id) ON DELETE RESTRICT,
    CONSTRAINT orders_tenancy_product_fk FOREIGN KEY (tenancy_id, product_id)
        REFERENCES commerce.tenancies (id, product_id) ON DELETE RESTRICT,
    CONSTRAINT orders_plan_fk FOREIGN KEY (plan_id, product_id)
        REFERENCES commerce.plans (id, product_id) ON DELETE RESTRICT,
    CONSTRAINT orders_price_fk FOREIGN KEY (plan_price_id, plan_id)
        REFERENCES commerce.plan_prices (id, plan_id) ON DELETE RESTRICT,
    CONSTRAINT orders_amounts_chk CHECK (
        price > 0 AND credit_applied >= 0 AND amount_due = price - credit_applied AND amount_due > 0
    ),
    CONSTRAINT orders_dates_chk CHECK (ends_on >= starts_on),
    CONSTRAINT orders_completed_chk CHECK ((status = 'completed') = (subscription_id IS NOT NULL)),
    CONSTRAINT orders_currency_chk CHECK (currency IN ('PEN', 'USD'))
);
-- BC-16: un pedido abierto por tenencia.
CREATE UNIQUE INDEX orders_one_open_uq ON commerce.orders (tenancy_id)
    WHERE status IN ('pending_payment', 'under_review');
CREATE INDEX orders_status_idx ON commerce.orders (status, created_at DESC);

CREATE TABLE commerce.payment_reports (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id      UUID NOT NULL,
    customer_id   UUID NOT NULL,
    method        commerce.payment_method NOT NULL,
    reference     VARCHAR(100),
    paid_on       DATE NOT NULL,
    amount        NUMERIC(12, 2) NOT NULL,
    comment       VARCHAR(500),
    status        commerce.payment_report_status NOT NULL DEFAULT 'pending',
    reported_by   UUID NOT NULL REFERENCES iam.users (id) ON DELETE RESTRICT,
    reviewed_by   UUID REFERENCES iam.users (id) ON DELETE RESTRICT,
    reviewed_at   TIMESTAMPTZ,
    review_note   VARCHAR(500),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT payment_reports_order_fk FOREIGN KEY (order_id, customer_id)
        REFERENCES commerce.orders (id, customer_id) ON DELETE RESTRICT,
    CONSTRAINT payment_reports_amount_chk CHECK (amount > 0),
    CONSTRAINT payment_reports_review_chk CHECK (
        (status = 'pending') = (reviewed_at IS NULL) AND (status = 'pending') = (reviewed_by IS NULL)
    ),
    CONSTRAINT payment_reports_rejected_note_chk CHECK (status <> 'rejected' OR review_note IS NOT NULL)
);
CREATE UNIQUE INDEX payment_reports_one_pending_uq ON commerce.payment_reports (order_id) WHERE status = 'pending';

CREATE TABLE commerce.payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id     UUID NOT NULL,
    customer_id         UUID NOT NULL,
    amount              NUMERIC(12, 2) NOT NULL,
    currency            CHAR(3) NOT NULL,
    method              commerce.payment_method NOT NULL,
    reference           VARCHAR(100),
    paid_on             DATE NOT NULL,
    comment             VARCHAR(500),
    source              commerce.payment_source NOT NULL,
    payment_report_id   UUID REFERENCES commerce.payment_reports (id) ON DELETE RESTRICT,
    gateway_provider    VARCHAR(30),
    gateway_reference   VARCHAR(100),
    recorded_by         UUID REFERENCES iam.users (id) ON DELETE RESTRICT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT payments_subscription_uq UNIQUE (subscription_id),
    CONSTRAINT payments_report_uq UNIQUE (payment_report_id),
    CONSTRAINT payments_subscription_fk FOREIGN KEY (subscription_id, customer_id)
        REFERENCES commerce.subscriptions (id, customer_id) ON DELETE RESTRICT,
    CONSTRAINT payments_amount_chk CHECK (amount > 0),
    CONSTRAINT payments_source_chk CHECK (
        (source = 'manual' AND recorded_by IS NOT NULL AND payment_report_id IS NULL AND gateway_provider IS NULL)
        OR (source = 'portal_report' AND recorded_by IS NOT NULL AND payment_report_id IS NOT NULL)
        OR (source = 'gateway' AND gateway_provider IS NOT NULL AND gateway_reference IS NOT NULL)
    )
);
CREATE INDEX payments_customer_idx ON commerce.payments (customer_id, paid_on DESC);

-- BC-15: el pago confirma exactamente el monto de su suscripción con cobro.
CREATE OR REPLACE FUNCTION commerce.check_payment_amount()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_amount   NUMERIC(12, 2);
    v_currency CHAR(3);
BEGIN
    SELECT amount_due, currency INTO v_amount, v_currency
    FROM commerce.subscriptions WHERE id = NEW.subscription_id;
    IF v_amount IS DISTINCT FROM NEW.amount OR v_currency IS DISTINCT FROM NEW.currency THEN
        RAISE EXCEPTION 'payment must match subscription amount_due % %', v_amount, v_currency
            USING ERRCODE = 'check_violation', CONSTRAINT = 'payments_amount_matches_chk';
    END IF;
    RETURN NEW;
END;
$$;

-- BC-15: toda suscripción con cobro (amount_due > 0) tiene su pago al confirmar la transacción.
CREATE OR REPLACE FUNCTION commerce.require_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.amount_due > 0 AND NOT EXISTS (
        SELECT 1 FROM commerce.payments WHERE subscription_id = NEW.id
    ) THEN
        RAISE EXCEPTION 'subscription % requires a payment', NEW.id
            USING ERRCODE = 'check_violation', CONSTRAINT = 'subscriptions_payment_required_chk';
    END IF;
    RETURN NULL;
END;
$$;

-- =============================================================================
-- INTEGRACIÓN CON LOS SAAS
-- =============================================================================
CREATE TABLE integration.product_credentials (
    product_id               UUID PRIMARY KEY REFERENCES catalog.products (id) ON DELETE CASCADE,
    webhook_url              VARCHAR(500),
    webhook_secret           BYTEA,
    webhook_key_version      SMALLINT,
    api_key_hash             CHAR(64),
    api_key_prefix           VARCHAR(12),
    secret_rotated_at        TIMESTAMPTZ,
    api_key_rotated_at       TIMESTAMPTZ,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT product_credentials_url_chk CHECK (webhook_url IS NULL OR webhook_url ~ '^https?://'),
    CONSTRAINT product_credentials_secret_chk CHECK ((webhook_secret IS NULL) = (webhook_key_version IS NULL)),
    CONSTRAINT product_credentials_api_key_chk CHECK ((api_key_hash IS NULL) = (api_key_prefix IS NULL))
);
CREATE UNIQUE INDEX product_credentials_api_key_uq ON integration.product_credentials (api_key_hash)
    WHERE api_key_hash IS NOT NULL;

CREATE TABLE integration.events (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id            UUID NOT NULL DEFAULT gen_random_uuid(),
    product_id          UUID NOT NULL REFERENCES catalog.products (id) ON DELETE RESTRICT,
    tenancy_id          UUID REFERENCES commerce.tenancies (id) ON DELETE RESTRICT,
    event_type          VARCHAR(60) NOT NULL,
    payload             JSONB NOT NULL,
    secret_payload      BYTEA,
    secret_key_version  SMALLINT,
    status              integration.event_status NOT NULL DEFAULT 'pending',
    attempts            SMALLINT NOT NULL DEFAULT 0,
    next_attempt_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_status_code    SMALLINT,
    last_error          VARCHAR(500),
    delivered_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT events_event_id_uq UNIQUE (event_id),
    CONSTRAINT events_type_chk CHECK (event_type ~ '^[a-z_]+\.[a-z_]+$'),
    CONSTRAINT events_secret_chk CHECK ((secret_payload IS NULL) = (secret_key_version IS NULL)),
    CONSTRAINT events_delivered_chk CHECK ((status = 'delivered') = (delivered_at IS NOT NULL)),
    -- BC-18: los datos sensibles se borran al entregar.
    CONSTRAINT events_secret_cleared_chk CHECK (status <> 'delivered' OR secret_payload IS NULL)
);
CREATE INDEX events_pending_idx ON integration.events (next_attempt_at) WHERE status = 'pending';
CREATE INDEX events_tenancy_idx ON integration.events (tenancy_id, id);

CREATE TABLE integration.usage_reports (
    tenancy_id    UUID NOT NULL,
    customer_id   UUID NOT NULL,
    product_id    UUID NOT NULL,
    feature_id    UUID NOT NULL,
    used          BIGINT NOT NULL,
    reported_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (tenancy_id, feature_id),
    CONSTRAINT usage_reports_tenancy_fk FOREIGN KEY (tenancy_id, customer_id)
        REFERENCES commerce.tenancies (id, customer_id) ON DELETE RESTRICT,
    CONSTRAINT usage_reports_tenancy_product_fk FOREIGN KEY (tenancy_id, product_id)
        REFERENCES commerce.tenancies (id, product_id) ON DELETE RESTRICT,
    CONSTRAINT usage_reports_feature_fk FOREIGN KEY (feature_id, product_id)
        REFERENCES catalog.features (id, product_id) ON DELETE CASCADE,
    CONSTRAINT usage_reports_used_chk CHECK (used >= 0)
);

-- =============================================================================
-- AUDITORÍA
-- =============================================================================
CREATE TABLE audit.audit_logs (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id     UUID REFERENCES crm.customers (id) ON DELETE RESTRICT,
    actor_user_id   UUID REFERENCES iam.users (id) ON DELETE RESTRICT,
    actor_role      VARCHAR(30),
    action          VARCHAR(80) NOT NULL,
    entity_type     VARCHAR(60) NOT NULL,
    entity_id       UUID,
    before_data     JSONB,
    after_data      JSONB,
    reason          VARCHAR(255),
    ip_address      INET,
    user_agent      VARCHAR(255),
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT audit_logs_action_chk CHECK (action ~ '^[a-z_]+\.[a-z_]+$')
);
CREATE INDEX audit_logs_occurred_idx ON audit.audit_logs (occurred_at DESC);
CREATE INDEX audit_logs_customer_idx ON audit.audit_logs (customer_id, occurred_at DESC);
CREATE INDEX audit_logs_entity_idx ON audit.audit_logs (entity_type, entity_id);

-- =============================================================================
-- TRIGGERS
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT DISTINCT c.table_schema, c.table_name
        FROM information_schema.columns AS c
        WHERE c.column_name = 'updated_at'
          AND c.table_schema IN ('iam', 'crm', 'catalog', 'commerce', 'integration')
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_at ON %I.%I', r.table_schema, r.table_name);
        EXECUTE format(
            'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON %I.%I
             FOR EACH ROW EXECUTE FUNCTION ref.set_updated_at()',
            r.table_schema, r.table_name);
    END LOOP;
END;
$$;

CREATE TRIGGER trg_users_keep_customer_admin
    BEFORE UPDATE OF role, is_active ON iam.users
    FOR EACH ROW EXECUTE FUNCTION iam.keep_active_customer_admin();

CREATE TRIGGER trg_users_revoke_sessions
    AFTER UPDATE OF is_active ON iam.users
    FOR EACH ROW EXECUTE FUNCTION iam.revoke_sessions_on_deactivation();

CREATE TRIGGER trg_products_identity
    BEFORE UPDATE ON catalog.products
    FOR EACH ROW EXECUTE FUNCTION catalog.reject_product_code_change();

CREATE TRIGGER trg_features_identity
    BEFORE UPDATE ON catalog.features
    FOR EACH ROW EXECUTE FUNCTION catalog.reject_feature_identity_change();

CREATE TRIGGER trg_plans_config_immutable
    BEFORE UPDATE ON commerce.plans
    FOR EACH ROW EXECUTE FUNCTION commerce.reject_plan_config_change();

CREATE TRIGGER trg_plan_prices_immutable
    BEFORE UPDATE ON commerce.plan_prices
    FOR EACH ROW EXECUTE FUNCTION commerce.reject_plan_config_change();

CREATE TRIGGER trg_plan_entitlements_immutable
    BEFORE UPDATE ON commerce.plan_entitlements
    FOR EACH ROW EXECUTE FUNCTION commerce.reject_plan_config_change();

CREATE TRIGGER trg_payments_amount
    BEFORE INSERT ON commerce.payments
    FOR EACH ROW EXECUTE FUNCTION commerce.check_payment_amount();

CREATE TRIGGER trg_payments_append_only
    BEFORE UPDATE OR DELETE ON commerce.payments
    FOR EACH ROW EXECUTE FUNCTION audit.reject_mutation();

CREATE CONSTRAINT TRIGGER trg_subscriptions_payment_required
    AFTER INSERT ON commerce.subscriptions
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION commerce.require_payment();

CREATE TRIGGER trg_audit_logs_append_only
    BEFORE UPDATE OR DELETE ON audit.audit_logs
    FOR EACH ROW EXECUTE FUNCTION audit.reject_mutation();

REVOKE TRUNCATE ON audit.audit_logs, commerce.payments FROM PUBLIC;

-- =============================================================================
-- ROW-LEVEL SECURITY (aislamiento por cliente en el portal)
-- El portal fija el cliente por transacción:  SET LOCAL app.customer_id = '<uuid>';
-- El rol del portal no tiene BYPASSRLS; el del staff sí y sus cambios se auditan.
-- =============================================================================
ALTER TABLE crm.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm.customers FORCE ROW LEVEL SECURITY;
CREATE POLICY customer_isolation ON crm.customers
    USING (id = NULLIF(current_setting('app.customer_id', true), '')::UUID)
    WITH CHECK (id = NULLIF(current_setting('app.customer_id', true), '')::UUID);

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'commerce.tenancies', 'commerce.subscriptions', 'commerce.orders',
        'commerce.payment_reports', 'commerce.payments', 'integration.usage_reports',
        'audit.audit_logs', 'iam.idempotency_keys'
    ]
    LOOP
        EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', t);
        EXECUTE format(
            $p$CREATE POLICY customer_isolation ON %s
               USING (customer_id = NULLIF(current_setting('app.customer_id', true), '')::UUID)
               WITH CHECK (customer_id = NULLIF(current_setting('app.customer_id', true), '')::UUID)$p$,
            t);
    END LOOP;
END;
$$;

-- =============================================================================
-- FIN DEL ESQUEMA
-- =============================================================================
