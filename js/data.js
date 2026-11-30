// Departamentos e catálogo inicial da EXCLUSIVA - By Hellem Costa

const INITIAL_DEPARTMENTS = [
  'Scarpins',
  'Sandálias',
  'Botas',
  'Mules',
  'Rasteiras',
  'Tênis Casual',
  'Saltos Festa'
];

const INITIAL_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Scarpin Clássico Borgonha Verniz',
    brand: 'Exclusiva Atelier',
    department: 'Scarpins',
    price: 269.90,
    oldPrice: 329.90,
    inStock: true,
    stockQty: 6,
    deliveryTime: 'Pronta entrega • 1 a 3 dias úteis',
    promoTag: 'Promoção',
    featured: true,
    sizes: ['34', '35', '36', '37', '38', '39'],
    description: 'Scarpin bico fino em verniz tom vinho borgonha com salto 9cm e palmilha acolchoada de alto conforto.',
    images: [
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?auto=format&fit=crop&w=800&q=80'
    ]
  },
  {
    id: 'prod-2',
    name: 'Sandália Tiras Finas Dourada Festa',
    brand: 'Schutz',
    department: 'Saltos Festa',
    price: 289.90,
    oldPrice: 379.90,
    inStock: true,
    stockQty: 3,
    deliveryTime: 'Pronta entrega • 1 a 3 dias úteis',
    promoTag: 'Promoção Relâmpago',
    featured: true,
    sizes: ['35', '36', '37', '38'],
    description: 'Sandália minimalista com tiras delicadas metalizadas e fechamento ajustável no tornozelo.',
    images: [
      'https://images.unsplash.com/photo-1562273138-f46be4ebdf33?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80'
    ]
  },
  {
    id: 'prod-3',
    name: 'Bota Cano Curto Couro Nude',
    brand: 'Arezzo',
    department: 'Botas',
    price: 389.00,
    oldPrice: null,
    inStock: false,
    stockQty: 0,
    deliveryTime: 'Sob encomenda • 7 a 12 dias úteis',
    promoTag: 'Exclusivo',
    featured: true,
    sizes: ['34', '35', '36', '37', '38', '39', '40'],
    description: 'Bota elegante em couro legítimo com salto bloco confortável de 6,5cm. Encomendada diretamente sob sua numeração.',
    images: [
      'https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=800&q=80'
    ]
  },
  {
    id: 'prod-4',
    name: 'Mule Salto Bloco Off-White',
    brand: 'Exclusiva Atelier',
    department: 'Mules',
    price: 179.90,
    oldPrice: 249.90,
    inStock: true,
    stockQty: 4,
    deliveryTime: 'Pronta entrega • 1 a 3 dias úteis',
    promoTag: 'Queima de Estoque',
    featured: false,
    sizes: ['34', '35', '36', '37', '38'],
    description: 'Mule prático e sofisticado para o dia a dia, com bico quadrado moderno e acabamento macio.',
    images: [
      'https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?auto=format&fit=crop&w=800&q=80'
    ]
  }
];
