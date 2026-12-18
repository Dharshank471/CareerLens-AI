from alembic import op
import sqlalchemy as sa

revision = "002"
down_revision = "001"


def upgrade():
    if not sa.inspect(op.get_bind()).has_table("quiz_draws"):
        op.create_table(
            "quiz_draws",
            sa.Column("owner", sa.Integer, sa.ForeignKey("users.id"), primary_key=True),
            sa.Column("token", sa.String, nullable=False),
            sa.Column("indices", sa.JSON, nullable=False),
        )


def downgrade():
    op.drop_table("quiz_draws")
