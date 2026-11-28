"""Exporta el contrato OpenAPI sin levantar el servidor.

    poetry run python scripts/export_openapi.py ../frontend/openapi.json

El frontend genera sus tipos desde este archivo con openapi-typescript. Un cambio incompatible
en la API rompe la compilación de la web, no producción (standards/coding.md §7.2).
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import create_app


def main() -> None:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("openapi.json")
    schema = create_app().openapi()
    target.write_text(json.dumps(schema, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OpenAPI exportado en {target}")


if __name__ == "__main__":
    main()
