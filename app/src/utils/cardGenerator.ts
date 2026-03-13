import type { Board, GeneratedCard } from "../types/game";

function randomNums(min: number, max: number, count: number): number[] {
  const nums: number[] = [];
  while (nums.length < count) {
    const n = Math.floor(Math.random() * (max - min + 1)) + min;
    if (!nums.includes(n)) nums.push(n);
  }
  return nums;
}

export function generateBoard(): Board {
  const ranges = [
    [1, 15], // B
    [16, 30], // I
    [31, 45], // N
    [46, 60], // G
    [61, 75], // O
  ];

  const columns = ranges.map(([min, max]) => randomNums(min, max, 5));

  const board: Board = Array.from({ length: 5 }, (_, r) =>
    columns.map((c) => ({ value: c[r], marked: false })),
  );

  // Free space in center
  board[2][2] = { value: "FREE", marked: true };

  return board;
}

export function generateMultipleCards(count: number = 5): GeneratedCard[] {
  const cards: GeneratedCard[] = [];

  for (let i = 0; i < count; i++) {
    const board = generateBoard();
    const card: GeneratedCard = {
      id: crypto.randomUUID(),
      board,
      preview: board[0].map((cell) => cell.value as number), // First row preview
    };
    cards.push(card);
  }

  return cards;
}
