/**
 * Base de conocimiento integrada — Guía de criterios de daño.
 * Se muestra en un modal de ayuda ("?") accesible desde los Pasos 3, 4 y 5.
 */
export const GUIA_CRITERIOS_DANO = [
    {
        titulo: 'Concreto Armado (Columnas, vigas, losas, uniones)',
        niveles: [
            { nivel: 'Menor', descripcion: 'Grietas < 1 mm.' },
            {
                nivel: 'Moderado',
                descripcion: 'Grietas entre 1 mm y 2 mm (en uniones: caída de recubrimiento y exposición de acero; en vigas: aplastamiento local).',
            },
            {
                nivel: 'Severo',
                descripcion: 'Grietas > 2 mm, desconchado/caída de recubrimiento, grietas diagonales en nodos.',
            },
            {
                nivel: 'Completo',
                descripcion: 'Caída de porciones de concreto, pandeo o fractura de barras de refuerzo, acortamiento de columna o desplazamiento vertical/residual.',
            },
        ],
    },
    {
        titulo: 'Muros de Concreto Armado',
        niveles: [
            { nivel: 'Menor', descripcion: 'Grietas < 2 mm.' },
            { nivel: 'Moderado', descripcion: 'Grietas entre 2 mm y 6 mm.' },
            { nivel: 'Severo', descripcion: 'Grietas > 6 mm, caída de recubrimiento.' },
            { nivel: 'Completo', descripcion: 'Pandeo/fractura de barras, desplazamiento residual.' },
        ],
    },
    {
        titulo: 'Muros Portantes de Mampostería Estructural',
        niveles: [
            { nivel: 'Leve', descripcion: 'Grietas ≤ 1 mm.' },
            { nivel: 'Moderado', descripcion: 'Grietas diagonales entre 1 mm y 3 mm.' },
            {
                nivel: 'Severo',
                descripcion: 'Grietas diagonales > 3 mm, dislocación de piezas.',
            },
            {
                nivel: 'Completo',
                descripcion: 'Desprendimiento de piezas, daño en machones/vigas de corona, desplome parcial.',
            },
        ],
    },
    {
        titulo: 'Paredes de Relleno (Tabiquería — Paso 5)',
        niveles: [
            { nivel: 'Leve', descripcion: 'Riesgo (a): grietas ≤ 1 mm.' },
            {
                nivel: 'Moderado',
                descripcion: 'Riesgo (b): grietas de varios mm/cm (1 mm a 10 mm), grietas diagonales, desprendimiento en esquinas/ventanas, separación pared-estructura.',
            },
            {
                nivel: 'Completo',
                descripcion: 'Riesgo (c): derrumbe parcial o total de porciones de la pared.',
            },
        ],
    },
    {
        titulo: 'Estructuras de Acero (Columnas, vigas, uniones, arriostramientos)',
        niveles: [
            {
                nivel: 'Menor',
                descripcion: 'Deformaciones casi imperceptibles (pandeo esperado en arriostramientos concéntricos).',
            },
            {
                nivel: 'Moderado',
                descripcion: 'Deformaciones visibles, pandeo incipiente en secciones o placa base.',
            },
            { nivel: 'Severo', descripcion: 'Pandeo local en vigas/columnas/conexiones.' },
            {
                nivel: 'Completo',
                descripcion: 'Fractura de sección, planchas, soldaduras, tornillos/pernos o placa base.',
            },
        ],
    },
];
export const AVISO_LEGAL_FIJO = 'NOTA IMPORTANTE: Pueden existir situaciones no previstas que se escapan al alcance de esta ' +
    'inspección. El responsable de la edificación y sus residentes deben solicitar hacer los ' +
    'estudios adicionales y reparaciones requeridas. Las condiciones de estabilidad de la ' +
    'edificación pueden cambiar y en dicho caso deberán pedir una nueva evaluación a las ' +
    'autoridades.';
export const COLORES_ETIQUETA = {
    VERDE: { fondo: '#1E8E3E', texto: '#FFFFFF' },
    // #F9A825 (tono anterior) se veía demasiado cercano al naranja de marca
    // (#F97316): ambos tienen un matiz muy similar. #CA8A04 es un amarillo
    // oscuro/dorado claramente distinguible del naranja, con buen contraste
    // con el texto oscuro (ver verificación WCAG en el PR de este cambio).
    AMARILLA: { fondo: '#CA8A04', texto: '#1A1A1A' },
    ROJA: { fondo: '#D32F2F', texto: '#FFFFFF' },
};
export const ESTADOS_VENEZUELA = [
    'Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo',
    'Cojedes', 'Delta Amacuro', 'Distrito Capital', 'Falcón', 'Guárico', 'Lara',
    'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta', 'Portuguesa', 'Sucre',
    'Táchira', 'Trujillo', 'La Guaira', 'Yaracuy', 'Zulia',
];
