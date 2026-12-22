export type MonsterType = 'soi' | 'gau' | 'sutu';

export const MONSTERS = {
    soi:  { name: 'Sói',   mau: 600,  cong: 110, thu: 30, tocDo: 105, baoKich: 10, ne: 8, chinhXac: 90, skills: [] as string[] },
    gau:  { name: 'Gấu',   mau: 1200, cong: 140, thu: 70, tocDo: 60,  baoKich: 5,  ne: 3, chinhXac: 88, skills: ['Gấu Vỗ Đất']},
    sutu: { name: 'Sư Tử', mau: 2800, cong: 160, thu: 90, tocDo: 100, baoKich: 15, ne: 5, chinhXac: 95, skills: ['Sư Tử Hống'] },
};

export interface Stage {
    monsters: MonsterType[];
    boss?: boolean;
    mul: number;   // nhân vào máu và công của quái
    level: number; // cấp nên có
    gold: number;
    exp: number;   // tổng EXP cả đội
}

export const STAGES: Stage[] = [
    { monsters: ['soi'], mul: 5, level: 1, gold: 2000, exp: 800 },
    { monsters: ['soi', 'soi'], mul: 4.2, level: 1, gold: 2500, exp: 1200 },
    { monsters: ['soi', 'soi', 'soi'], mul: 3.1, level: 2, gold: 3000, exp: 1600 },
    { monsters: ['soi', 'soi', 'soi', 'soi'], mul: 2.45, level: 2, gold: 3500, exp: 2000 },
    { monsters: ['gau'], boss: true, mul: 2.75, level: 3, gold: 8000, exp: 4000 },
    { monsters: ['gau', 'soi', 'soi'], mul: 2.95, level: 4, gold: 4500, exp: 3000 },
    { monsters: ['gau', 'gau', 'soi'], mul: 2.6, level: 5, gold: 5000, exp: 3500 },
    { monsters: ['gau', 'gau', 'gau'], mul: 2.25, level: 6, gold: 6000, exp: 4000 },
    { monsters: ['gau', 'gau', 'gau', 'soi', 'soi', 'soi'], mul: 1.7, level: 8, gold: 7000, exp: 5000 },
    { monsters: ['sutu'], boss: true, mul: 1.95, level: 10, gold: 15000, exp: 10000 },
];
