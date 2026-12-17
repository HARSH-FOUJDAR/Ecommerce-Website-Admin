const A = '/images/avatars/';
const S = '/images/stores/';
const P = '/images/products/';

export const wallet = [
  { label: 'Commission Earned', value: 17093.36, icon: '/admin/icons/ce.png' },
  { label: 'Delivery Charge Earned', value: 1785, icon: '/admin/icons/dce.png' },
  { label: 'Total Tax Collected', value: 3210.79, icon: '/admin/icons/ttc.png' },
  { label: 'Pending Amount', value: 8279.64, icon: '/admin/icons/pa.png' },
];

export const inHouseEarning = 54401.7;

export const deliveryMen = [
  { name: 'Will Smith', rating: '4.50', delivered: 14, img: '/admin/uploads/delivery-man/2022-11-20-6379f432228b8.png' },
  { name: 'Demo Deliveryman 1', rating: '0.00', delivered: 4, img: '' },
  { name: 'Test test', rating: '0.00', delivered: 4, img: '' },
  { name: 'Demo Deliveryman', rating: '0.00', delivered: 5, img: '/admin/uploads/delivery-man/2022-10-12-634697b897451.png' },
];

export const topCustomers = [
  { id: 2, name: 'Robert Downey', email: 'r****@**mer.com', orders: 156, img: `${A}2023-10-22-653506eb48f9d.png` },
  { id: 9, name: 'Devid Jack', email: 't****@**mer.com', orders: 24, img: `${A}2023-10-22-653505294d18e.png` },
  { id: 6, name: 'Paul Rudd', email: 'p****@**mer.com', orders: 10, img: `${A}2023-10-22-653507987a757.png` },
  { id: 4, name: 'Chris Evans', email: 'c****@**mer.com', orders: 15, img: `${A}2023-10-22-65350664ec145.png` },
  { id: 5, name: 'Tom Holland', email: 't****@**mer.com', orders: 9, img: `${A}2023-10-22-65350726ce43b.png` },
  { id: 8, name: 'Anthony Mackie', email: 't****@**mer.com', orders: 3, img: `${A}2023-10-22-653506af4b5ec.png` },
];

export const popularStores = [
  { id: 2, name: 'GigaMart', wishlists: 4, img: `${S}2024-10-14-670cf1f538ff5.webp` },
  { id: 1, name: 'NextWave Electronics', wishlists: 3, img: `${S}2024-10-17-6710eeb164beb.webp` },
  { id: 3, name: 'GadgetHub', wishlists: 1, img: `${S}2024-10-17-6710ef5d30d3b.webp`, verified: true },
  { id: 9, name: 'TechNova', wishlists: 1, img: `${S}2024-10-14-670cf4967310a.webp`, verified: true },
];

export const topStores = [
  { id: 1, name: 'NextWave Electronics', earning: 25201.63, img: `${S}2024-10-17-6710eeb164beb.webp` },
  { id: 2, name: 'GigaMart', earning: 18659.51, img: `${S}2024-10-14-670cf1f538ff5.webp` },
  { id: 10, name: 'ElectroSphere', earning: 8878.78, img: `${S}2024-10-14-670cf33196ef4.webp`, verified: true },
  { id: 3, name: 'GadgetHub', earning: 7822.48, img: `${S}2024-10-17-6710ef5d30d3b.webp`, verified: true },
];

export const products = {
  inhouse: {
    rated: [
      { id: 29, name: 'Fitbit Versa 4', rating: 5, count: 2, img: `${P}2024-10-16-670f935ddc5ea.webp` },
      { id: 36, name: 'French Door Fridge', rating: 5, count: 1, img: `${P}2024-10-19-67133fcbeeed3.webp` },
    ],
    selling: [
      { id: 1, name: 'Mighty Rock VR', total: 3600, sold: 8, img: `${P}2024-10-16-670fa7b386b31.webp` },
      { id: 29, name: 'Fitbit Versa 4', total: 36000, sold: 8, img: `${P}2024-10-16-670f935ddc5ea.webp` },
      { id: 4, name: 'The school of life - emotional baggage tote bag - canvas tote bag (navy)', total: 3430, sold: 7, img: '' },
      { id: 22, name: 'Artificial Leather Shoes for Men by Mosharrof Shoes', total: 247.5, sold: 5, img: '' },
      { id: 27, name: 'New Fashionable Box Balance Heel shoes for Women', total: 1800, sold: 4, img: '' },
    ],
  },
  vendor: {
    rated: [
      { id: 12, name: 'Intel Celeron N5095', rating: 5, count: 2, img: `${P}2024-10-19-67139ef6e0845.webp` },
      { id: 6, name: 'Ear Headphones', rating: 5, count: 1, img: `${P}2024-10-19-671389b0acd70.webp` },
      { id: 8, name: 'VIZIO 55” 4K', rating: 5, count: 1, img: `${P}2024-10-19-671390834e8fb.webp` },
      { id: 9, name: 'MacBook Laptops', rating: 5, count: 1, img: `${P}2024-10-19-67139dfa081c7.webp` },
    ],
    selling: [
      { id: 16, name: 'London Beauty Soap Bar', total: 5850, sold: 13, img: '' },
      { id: 17, name: 'LG 75" Class 8K', total: 5400, sold: 12, img: `${P}2024-10-19-67139264e3e2c.webp` },
      { id: 49, name: 'RadioShack Speaker', total: 22570, sold: 6, img: `${P}2024-10-19-671387aa25ff9.webp` },
      { id: 12, name: 'Intel Celeron N5095', total: 2096, sold: 5, img: `${P}2024-10-19-67139ef6e0845.webp` },
      { id: 3, name: 'Apple Watch Series 10', total: 20000, sold: 4, img: `${P}2024-10-16-670f9b4add570.webp` },
    ],
  },
};

export const DELIVERY_MEN_COUNT = 4;
