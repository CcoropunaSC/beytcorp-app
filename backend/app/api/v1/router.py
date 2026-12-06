"""Router de la versión 1. Cada módulo registra aquí su router."""

from fastapi import APIRouter

from app.api import jobs
from app.audit.router import router as audit_router
from app.catalog.public_router import router as public_catalog_router
from app.catalog.router import router as catalog_router
from app.commerce.dashboard import router as dashboard_router
from app.commerce.router import payments_router, plans_router, tenancies_router
from app.customers.router import router as customers_router
from app.iam.router import router as auth_router
from app.iam.staff_router import router as staff_users_router
from app.integration.router import admin_router as integration_admin_router
from app.integration.router import saas_router
from app.portal.router import router as portal_router

api_router = APIRouter()

for router in (
    auth_router,
    public_catalog_router,
    portal_router,
    dashboard_router,
    staff_users_router,
    catalog_router,
    integration_admin_router,
    plans_router,
    customers_router,
    tenancies_router,
    payments_router,
    audit_router,
    saas_router,
    jobs.router,
):
    api_router.include_router(router)
