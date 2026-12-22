export type StatKey = 'mau' | 'cong' | 'thu' | 'tocDo' | 'baoKich' | 'ne' | 'chinhXac';

export interface Hero {
    name: string;
    image: string; // tên file trong assets/resources/images
    cap: number;
    base: Record<StatKey, number>; // chỉ số gốc, chưa tính trang bị
    skills: string[];
    duyenPhan: string;
}

// tên, ảnh, cấp, máu, công, thủ, tốc độ, bạo kích %, né %, chính xác %, kỹ năng 1, kỹ năng 2, duyên phận
type Row = [string, string, number, number, number, number, number, number, number, number, string, string, string];

const LIST: Row[] = [
    ['Alberon', 'alberon', 1, 1200, 150, 80, 95, 10, 5, 90, 'Kiếm Khí', 'Hộ Thể', 'Chưa kích hoạt'],
    ['Cain', 'cain', 1, 1500, 130, 110, 80, 8, 4, 88, 'Phá Giáp', 'Chấn Địa', 'Chưa kích hoạt'],
    ['Zupitere', 'zupitere', 4, 1100, 190, 70, 100, 15, 6, 92, 'Chấn Địa', 'Liên Hoàn', 'Chưa kích hoạt'],
    ['Victoria', 'victoria', 1, 1000, 170, 70, 110, 18, 10, 93, 'Ám Tiễn', 'Liên Hoàn', 'Chưa kích hoạt'],
    ['Teasan', 'teasan', 2, 1400, 160, 90, 90, 12, 5, 89, 'Liên Hoàn', 'Phá Giáp', 'Chưa kích hoạt'],
    ['Priya', 'priya', 3, 950, 140, 75, 105, 9, 12, 91, 'Hồi Xuân', 'Hộ Thể', 'Chưa kích hoạt'],
    ['Mirsyl', 'mirsyl', 2, 1050, 175, 65, 115, 20, 14, 94, 'Ám Tiễn', 'Kiếm Khí', 'Chưa kích hoạt'],
    ['Mano', 'mano', 1, 1700, 120, 130, 70, 6, 3, 85, 'Hộ Thể', 'Chấn Địa', 'Chưa kích hoạt'],
    ['Lyca', 'lyca', 3, 1150, 180, 75, 120, 22, 15, 90, 'Liên Hoàn', 'Ám Tiễn', 'Chưa kích hoạt'],
    ['Lily & Sha-Sha', 'lily_shasha', 5, 1300, 165, 85, 100, 14, 9, 92, 'Hồi Xuân', 'Kiếm Khí', 'Chưa kích hoạt'],
    ['Hela', 'hela', 4, 1250, 200, 70, 95, 17, 7, 91, 'Phá Giáp', 'Ám Tiễn', 'Chưa kích hoạt'],
    ['Evan', 'evan', 1, 1350, 145, 95, 90, 10, 6, 90, 'Kiếm Khí', 'Phá Giáp', 'Chưa kích hoạt'],
    ['Esthea', 'esthea', 3, 1000, 155, 80, 105, 13, 11, 95, 'Hồi Xuân', 'Liên Hoàn', 'Chưa kích hoạt'],
    ['Elena & Karadan', 'elena_karadan', 6, 1600, 185, 100, 90, 16, 8, 90, 'Chấn Địa', 'Hồi Xuân', 'Chưa kích hoạt'],
    ['Bang Chủ', 'bangchu', 8, 1900, 210, 130, 85, 15, 7, 93, 'Chấn Địa', 'Hộ Thể', 'Chưa kích hoạt'],
    ['Tiểu Long', 'tieulong', 2, 1100, 160, 70, 115, 19, 13, 89, 'Liên Hoàn', 'Kiếm Khí', 'Chưa kích hoạt'],
    ['Phượng Cô', 'phuongco', 4, 1050, 175, 75, 110, 18, 12, 94, 'Ám Tiễn', 'Hồi Xuân', 'Chưa kích hoạt'],
    ['Hắc Ưng', 'hacung', 5, 1200, 195, 65, 125, 25, 16, 92, 'Ám Tiễn', 'Phá Giáp', 'Chưa kích hoạt'],
    ['Bạch Hổ', 'bachho', 7, 1850, 180, 140, 75, 11, 4, 87, 'Chấn Địa', 'Phá Giáp', 'Chưa kích hoạt'],
    ['Lão Tiền Bối', 'laotienboi', 10, 2000, 240, 150, 100, 28, 18, 99, 'Kiếm Khí', 'Hộ Thể', 'Chưa kích hoạt'],
];

export const HEROES: Hero[] = LIST.map(([name, image, cap, mau, cong, thu, tocDo, baoKich, ne, chinhXac, kyNang1, kyNang2, duyenPhan]) => ({
    name,
    image,
    cap,
    base: { mau, cong, thu, tocDo, baoKich, ne, chinhXac },
    skills: [kyNang1, kyNang2],
    duyenPhan,
}));

// 4 vị trí trong đội, giá trị là chỉ số trong HEROES
export const team = [0, 1, 2, 3];
