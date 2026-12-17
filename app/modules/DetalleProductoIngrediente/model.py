from sqlmodel import Field, SQLModel


class DetalleProductoIngrediente(SQLModel, table=True):
    detalle_producto_id: int = Field(
        foreign_key="detalleproducto.id",
        primary_key=True
    )

    ingrediente_id: int = Field(
        foreign_key="ingrediente.id",
        primary_key=True
    )