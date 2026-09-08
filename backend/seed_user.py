from app.core.database import SessionLocal, Base, engine
from app.models.user import User, UserRole
from app.core.security import hash_password


def seed():
    # Ensure all tables exist in the database
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if old admin exists and update or check if new admin exists
        admin = db.query(User).filter(
            (User.email == "admin@wholesale.com") | (User.email == "admin@rbadhikari.com")
        ).first()

        if admin:
            admin.full_name = "Wholesale Stores Admin"
            admin.email = "admin@wholesale.com"
            admin.hashed_password = hash_password("wholesale123")
            admin.role = UserRole.ADMIN
            admin.is_active = True
            db.commit()
            print("Successfully updated admin user!")
            print("Email: admin@wholesale.com")
            print("Password: wholesale123")
            return

        new_admin = User(
            full_name="Wholesale Stores Admin",
            email="admin@wholesale.com",
            hashed_password=hash_password("wholesale123"),
            role=UserRole.ADMIN,
            is_active=True
        )
        db.add(new_admin)
        db.commit()
        print("Successfully seeded admin user!")
        print("Email: admin@wholesale.com")
        print("Password: wholesale123")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
