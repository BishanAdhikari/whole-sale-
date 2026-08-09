from app.core.database import SessionLocal, Base, engine
from app.models.user import User, UserRole
from app.core.security import hash_password


def seed():
    # Ensure all tables exist in the database
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == "admin@rbadhikari.com").first()
        if existing:
            print(f"Admin user already exists: {existing.email}")
            return

        admin = User(
            full_name="RB Adhikari Admin",
            email="admin@rbadhikari.com",
            hashed_password=hash_password("admin123"),
            role=UserRole.ADMIN,
            is_active=True
        )
        db.add(admin)
        db.commit()
        print("Successfully seeded admin user!")
        print("Email: admin@rbadhikari.com")
        print("Password: admin123")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
