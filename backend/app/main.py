import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import engine, Base
from app.api import auth_router, product_router, customer_router, sale_router, dashboard_router, supplier_router, expense_router
from app.core.backup import register_backup_listeners

# Register database-to-CSV synchronization hooks
register_backup_listeners()

# Create missing tables dynamically on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="R.B Adhikari Stores — Backend",
    description="Standalone POS and inventory management system for R.B Adhikari Stores.",
    version="1.0.0",
)

# Configure CORS origins
_ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3001,http://127.0.0.1:3001"
    ).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(auth_router)
app.include_router(product_router)
app.include_router(customer_router)
app.include_router(sale_router)
app.include_router(dashboard_router)
app.include_router(supplier_router)
app.include_router(expense_router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "rb-adhikari-stores-backend"}
