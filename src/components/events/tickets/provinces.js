// The provinces with a ticket and a photo frame. To add one: a photo in src/assets/images/provinces/<id>.webp, a line here,
// and the id in PROVINCES in server/events.js.
// layout: poster, postcard or window (see province.js); emblem: see emblems.js; colors: dark, main, light.
// scene: the height in the photo (0..1) that a photo frame shows above the text.
// credit: only for photos whose licence asks to name the photographer (README lists all sources).
export const PROVINCES = [
    { id: 'phnompenh', name: 'Phnom Penh', kh: 'ភ្នំពេញ', hint: 'Wat Phnom', layout: 'window', emblem: 'monument', colors: ['#0e1c4a', '#24429a', '#f6d88a'], night: '#080d22', credit: 'Radosław Botev, CC BY 3.0 PL' },
    { id: 'siemreap', name: 'Siem Reap', kh: 'សៀមរាប', hint: 'Ta Prohm temple', layout: 'window', emblem: 'temple', colors: ['#14281c', '#2f5a37', '#f1d99a'], night: '#0a140e', credit: 'Supanut Arunoprayote, CC BY 4.0' },
    { id: 'battambang', name: 'Battambang', kh: 'បាត់ដំបង', hint: 'The town and Sangkae river', layout: 'poster', emblem: 'rice', scene: 0.55, colors: ['#1a2354', '#3a4fa8', '#ffd27a'], credit: 'Maharaja1994, CC BY 4.0' },
    { id: 'kampot', name: 'Kampot', kh: 'កំពត', hint: 'Bokor mountain', layout: 'postcard', emblem: 'durian', colors: ['#1c3b2a', '#3f7d3c', '#f0c545'], credit: 'Petr Ruzicka, CC BY 2.0' },
    { id: 'kep', name: 'Kep', kh: 'កែប', hint: 'The seaside at sunset', layout: 'poster', emblem: 'crab', scene: 0.66, colors: ['#12233f', '#24557e', '#ffb27d'], credit: 'Nina R, CC BY 2.0' },
    { id: 'kampongsom', name: 'Kampong Som', kh: 'កំពង់សោម', hint: 'Koh Rong island', layout: 'poster', emblem: 'wave', scene: 0.5, colors: ['#04364a', '#0b7f8e', '#a5f0e4'], credit: 'Rômulo Gama Ferreira, CC BY 2.0' },
    { id: 'mondulkiri', name: 'Mondulkiri', kh: 'មណ្ឌលគិរី', hint: 'Chrey Thom waterfall', layout: 'poster', emblem: 'falls', scene: 0.52, colors: ['#10301f', '#2c6b41', '#d3ec9a'] },
    { id: 'pursat', name: 'Pursat', kh: 'ពោធិ៍សាត់', hint: 'The jade bowl monument', layout: 'postcard', emblem: 'orange', colors: ['#5a2408', '#d8641a', '#8fc7a4'] },
    { id: 'kampongcham', name: 'Kampong Cham', kh: 'កំពង់ចាម', hint: 'Kizuna bridge, Mekong', layout: 'postcard', emblem: 'bridge', colors: ['#17324d', '#b5482a', '#8fb9cf'], credit: 'James Antrobus, CC BY 2.0' },
    { id: 'kampongchhnang', name: 'Kampong Chhnang', kh: 'កំពង់ឆ្នាំង', hint: 'Kong Rei mountain', layout: 'poster', emblem: 'pot', scene: 0.72, colors: ['#3d1a10', '#9a4a28', '#ffcf9b'], credit: 'sovithya, CC BY 3.0' },
    { id: 'preyveng', name: 'Prey Veng', kh: 'ព្រៃវែង', hint: 'Fields and sugar palms', layout: 'postcard', emblem: 'palm', colors: ['#2c3d14', '#6d8f22', '#f2cf5b'], credit: 'Fumihiko Ueno, CC BY 3.0' },
    { id: 'kampongthom', name: 'Kampong Thom', kh: 'កំពង់ធំ', hint: 'Sambor Prei Kuk', layout: 'window', emblem: 'temple', colors: ['#3a1410', '#7d3020', '#f4d3a0'], night: '#160807' },
    { id: 'kandal', name: 'Kandal', kh: 'កណ្តាល', hint: 'Oudong', layout: 'window', emblem: 'lotus', colors: ['#10324a', '#2b6f94', '#fbe3a9'], night: '#07151f', credit: 'n ole, CC BY 2.0' },
    { id: 'pailin', name: 'Pailin', kh: 'ប៉ៃលិន', hint: 'Phnom Yat pagoda', layout: 'postcard', emblem: 'mountain', colors: ['#4a0f2a', '#a81e4c', '#f3c24f'] },
]
