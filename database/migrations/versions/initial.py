from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None


def upgrade():
    tables = sa.inspect(op.get_bind()).get_table_names()
    if "users" not in tables:
        op.create_table(
            "users",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("email", sa.String, nullable=False, unique=True),
            sa.Column("password", sa.String, nullable=False),
            sa.Column("role", sa.String),
            sa.Column("version", sa.Integer),
            sa.Column("profile", sa.JSON),
        )
    if "records" not in tables:
        op.create_table(
            "records",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("owner", sa.Integer, sa.ForeignKey("users.id"), index=True),
            sa.Column("kind", sa.String, index=True),
            sa.Column("data", sa.JSON),
        )


def downgrade():
    op.drop_table("records")
    op.drop_table("users")
