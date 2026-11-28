"""Registro de todos los modelos para Alembic. Importa aquí cada `models.py` de módulo nuevo."""

from app.audit import models as audit_models
from app.catalog import models as catalog_models
from app.commerce import models as commerce_models
from app.core.idempotency import models as idempotency_models
from app.core.models import Base
from app.customers import models as customers_models
from app.iam import models as iam_models
from app.integration import models as integration_models

__all__ = [
    "Base",
    "audit_models",
    "catalog_models",
    "commerce_models",
    "customers_models",
    "iam_models",
    "idempotency_models",
    "integration_models",
]
