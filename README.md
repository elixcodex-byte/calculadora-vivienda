# Calculadora de Vivienda

Aplicación web estática para estimar el desembolso inicial, la financiación hipotecaria y el esfuerzo mensual de una compra de vivienda.

## Características

- Segunda mano (ITP) y obra nueva (IVA + AJD), con tipos editables e independientes.
- Financiación del 80%, 85%, 90%, 95% o 100%, calculada exclusivamente sobre el precio de compraventa.
- Cuota hipotecaria mediante sistema francés.
- Desglose de entrada, impuestos, notaría, registro, gestoría, tasación, otros gastos y comisión inmobiliaria.
- Comparación de escenarios guardados en el navegador.
- Persistencia local mediante `localStorage`; no hay backend, analítica ni envío de datos.
- Diseño responsive para escritorio y móvil.

## Ejecutar en local

Abre `index.html` directamente en un navegador o sirve la carpeta con cualquier servidor estático.

## Publicar con GitHub Pages

1. En GitHub, abre **Settings → Pages**.
2. En **Build and deployment → Source**, selecciona **GitHub Actions**.
3. Guarda la configuración. El workflow `.github/workflows/pages.yml` comprueba la sintaxis de JavaScript y publica automáticamente el sitio cuando hay cambios en `main`.
4. Consulta **Actions** para comprobar que el despliegue ha terminado correctamente.

La URL esperada será: https://elixcodex-byte.github.io/calculadora-vivienda/

## Privacidad y almacenamiento

Los datos y escenarios se guardan en el almacenamiento local del navegador. No se sincronizan entre dispositivos, perfiles o navegadores y pueden borrarse al limpiar los datos del sitio. No introduzcas datos sensibles en dispositivos compartidos.

## Consideraciones

Los tipos fiscales son editables y los botones son referencias para simulación, no asesoramiento fiscal. Los tipos reducidos pueden exigir requisitos concretos. Los gastos introducidos son estimaciones editables. La cuota no incluye seguros, productos vinculados, comisiones bancarias ni otros conceptos no especificados.
