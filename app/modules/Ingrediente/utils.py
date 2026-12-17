from decimal import Decimal

from fastapi import HTTPException, status
from app.modules.UnidadMedida.model import UnidadMedida
from app.modules.Ingrediente.model import Ingrediente

from decimal import Decimal

def convertir_a_unidad_ingrediente(
    cantidad: Decimal,
    unidad_origen: UnidadMedida,
    ingrediente: Ingrediente,
) -> Decimal:
    unidad_destino = ingrediente.unidad_medida

    if unidad_origen.tipo != unidad_destino.tipo:
        raise ValueError(
            f"No se puede convertir de '{unidad_origen.simbolo}' ({unidad_origen.tipo}) "
            f"a '{unidad_destino.simbolo}' ({unidad_destino.tipo})"
        )

    # Si ya vienen en la misma unidad, evitamos divisiones innecesarias
    if unidad_origen.id == unidad_destino.id:
        return cantidad

    cantidad_en_base = cantidad * unidad_origen.factor_conversion
    return cantidad_en_base / unidad_destino.factor_conversion
    
