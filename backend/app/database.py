import os, secrets
from dotenv import load_dotenv
from sqlalchemy import create_engine, Column, Integer, String, JSON, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()
engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///database/local.db"))
Session = sessionmaker(engine, expire_on_commit=False)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)
    role = Column(String, default="Student")
    version = Column(Integer, default=lambda: secrets.randbelow(2000000000))
    profile = Column(JSON, default=dict)


class QuizDraw(Base):
    __tablename__ = "quiz_draws"
    owner = Column(Integer, ForeignKey("users.id"), primary_key=True)
    token = Column(String, nullable=False)
    indices = Column(JSON, nullable=False)


class Record(Base):
    __tablename__ = "records"
    id = Column(Integer, primary_key=True)
    owner = Column(Integer, ForeignKey("users.id"), index=True)
    kind = Column(String, index=True)
    data = Column(JSON)


def database():
    with Session() as db:
        yield db


if __name__ == "__main__":
    import getpass, sys
    from argon2 import PasswordHasher

    Base.metadata.create_all(engine)
    if len(sys.argv) > 1:
        assert sys.argv[1] in ("Administrator", "Coordinator")
        email = input("Email ").strip().lower()
        password = getpass.getpass("Password (12+ characters) ")
        if len(password) < 12:
            raise ValueError("Too short")
        with Session() as db:
            db.add(
                User(
                    email=email,
                    password=PasswordHasher().hash(password),
                    role=sys.argv[1],
                )
            )
            db.commit()
