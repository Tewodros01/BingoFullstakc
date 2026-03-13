import type { BingoPattern, Board } from "../types/game";

export interface BingoResult {
  hasBingo: boolean;
  pattern?: BingoPattern;
  winningCells?: { row: number; col: number }[];
}

export function checkBingo(
  board: Board,
  patterns: BingoPattern[] = ["line"],
): BingoResult {
  for (const pattern of patterns) {
    const result = checkPattern(board, pattern);
    if (result.hasBingo) {
      return result;
    }
  }
  return { hasBingo: false };
}

function checkPattern(board: Board, pattern: BingoPattern): BingoResult {
  switch (pattern) {
    case "line":
      return checkLines(board);
    case "full-house":
      return checkFullHouse(board);
    case "four-corners":
      return checkFourCorners(board);
    case "x-pattern":
      return checkXPattern(board);
    case "t-pattern":
      return checkTPattern(board);
    case "l-pattern":
      return checkLPattern(board);
    case "plus-pattern":
      return checkPlusPattern(board);
    case "diamond-pattern":
      return checkDiamondPattern(board);
    case "outer-edge":
      return checkOuterEdge(board);
    case "inner-square":
      return checkInnerSquare(board);
    default:
      return { hasBingo: false };
  }
}

function checkLines(board: Board): BingoResult {
  const size = 5;

  for (let r = 0; r < size; r++) {
    if (board[r].every((cell) => cell.marked)) {
      return {
        hasBingo: true,
        pattern: "line",
        winningCells: Array.from({ length: size }, (_, c) => ({
          row: r,
          col: c,
        })),
      };
    }
  }

  for (let c = 0; c < size; c++) {
    if (board.every((row) => row[c].marked)) {
      return {
        hasBingo: true,
        pattern: "line",
        winningCells: Array.from({ length: size }, (_, r) => ({
          row: r,
          col: c,
        })),
      };
    }
  }

  if (board.every((row, i) => row[i].marked)) {
    return {
      hasBingo: true,
      pattern: "line",
      winningCells: Array.from({ length: size }, (_, i) => ({
        row: i,
        col: i,
      })),
    };
  }

  if (board.every((row, i) => row[size - 1 - i].marked)) {
    return {
      hasBingo: true,
      pattern: "line",
      winningCells: Array.from({ length: size }, (_, i) => ({
        row: i,
        col: size - 1 - i,
      })),
    };
  }

  return { hasBingo: false };
}

function checkFullHouse(board: Board): BingoResult {
  const allMarked = board.every((row) => row.every((cell) => cell.marked));

  if (allMarked) {
    const winningCells = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        winningCells.push({ row: r, col: c });
      }
    }
    return {
      hasBingo: true,
      pattern: "full-house",
      winningCells,
    };
  }

  return { hasBingo: false };
}

function checkFourCorners(board: Board): BingoResult {
  const corners = [
    { row: 0, col: 0 },
    { row: 0, col: 4 },
    { row: 4, col: 0 },
    { row: 4, col: 4 },
  ];

  const allCornersMarked = corners.every(
    ({ row, col }) => board[row][col].marked,
  );

  if (allCornersMarked) {
    return {
      hasBingo: true,
      pattern: "four-corners",
      winningCells: corners,
    };
  }

  return { hasBingo: false };
}

function checkXPattern(board: Board): BingoResult {
  const size = 5;

  const mainDiag = board.every((row, i) => row[i].marked);

  const antiDiag = board.every((row, i) => row[size - 1 - i].marked);

  if (mainDiag && antiDiag) {
    const winningCells = [];
    for (let i = 0; i < size; i++) {
      winningCells.push({ row: i, col: i });
      if (i !== size - 1 - i) {
        winningCells.push({ row: i, col: size - 1 - i });
      }
    }

    return {
      hasBingo: true,
      pattern: "x-pattern",
      winningCells,
    };
  }

  return { hasBingo: false };
}

function checkTPattern(board: Board): BingoResult {
  const topRow = board[0].every((cell) => cell.marked);

  const middleCol = board.every((row) => row[2].marked);

  if (topRow && middleCol) {
    const winningCells = [];

    for (let c = 0; c < 5; c++) {
      winningCells.push({ row: 0, col: c });
    }

    for (let r = 1; r < 5; r++) {
      winningCells.push({ row: r, col: 2 });
    }

    return {
      hasBingo: true,
      pattern: "t-pattern",
      winningCells,
    };
  }

  return { hasBingo: false };
}

function checkLPattern(board: Board): BingoResult {
  const leftCol = board.every((row) => row[0].marked);

  const bottomRow = board[4].every((cell) => cell.marked);

  if (leftCol && bottomRow) {
    const winningCells = [];

    for (let r = 0; r < 5; r++) {
      winningCells.push({ row: r, col: 0 });
    }

    for (let c = 1; c < 5; c++) {
      winningCells.push({ row: 4, col: c });
    }

    return {
      hasBingo: true,
      pattern: "l-pattern",
      winningCells,
    };
  }

  return { hasBingo: false };
}

function checkPlusPattern(board: Board): BingoResult {
  const middleRow = board[2].every((cell) => cell.marked);

  const middleCol = board.every((row) => row[2].marked);

  if (middleRow && middleCol) {
    const winningCells = [];

    for (let c = 0; c < 5; c++) {
      winningCells.push({ row: 2, col: c });
    }

    for (let r = 0; r < 5; r++) {
      if (r !== 2) {
        winningCells.push({ row: r, col: 2 });
      }
    }

    return {
      hasBingo: true,
      pattern: "plus-pattern",
      winningCells,
    };
  }

  return { hasBingo: false };
}

function checkDiamondPattern(board: Board): BingoResult {
  const diamondCells = [
    { row: 1, col: 2 }, // Top
    { row: 2, col: 1 }, // Left
    { row: 2, col: 2 }, // Center (FREE)
    { row: 2, col: 3 }, // Right
    { row: 3, col: 2 }, // Bottom
  ];

  const allDiamondMarked = diamondCells.every(
    ({ row, col }) => board[row][col].marked,
  );

  if (allDiamondMarked) {
    return {
      hasBingo: true,
      pattern: "diamond-pattern",
      winningCells: diamondCells,
    };
  }

  return { hasBingo: false };
}

function checkOuterEdge(board: Board): BingoResult {
  const outerCells = [];

  for (let c = 0; c < 5; c++) {
    outerCells.push({ row: 0, col: c });
    outerCells.push({ row: 4, col: c });
  }

  for (let r = 1; r < 4; r++) {
    outerCells.push({ row: r, col: 0 });
    outerCells.push({ row: r, col: 4 });
  }

  const allOuterMarked = outerCells.every(
    ({ row, col }) => board[row][col].marked,
  );

  if (allOuterMarked) {
    return {
      hasBingo: true,
      pattern: "outer-edge",
      winningCells: outerCells,
    };
  }

  return { hasBingo: false };
}

function checkInnerSquare(board: Board): BingoResult {
  const innerCells = [];

  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= 3; c++) {
      innerCells.push({ row: r, col: c });
    }
  }

  const allInnerMarked = innerCells.every(
    ({ row, col }) => board[row][col].marked,
  );

  if (allInnerMarked) {
    return {
      hasBingo: true,
      pattern: "inner-square",
      winningCells: innerCells,
    };
  }

  return { hasBingo: false };
}

export function getPatternDescription(pattern: BingoPattern): string {
  const descriptions = {
    line: "Any horizontal, vertical, or diagonal line",
    "full-house": "Complete bingo card",
    "four-corners": "All four corner squares",
    "x-pattern": "Both diagonal lines forming an X",
    "t-pattern": "Top row plus middle column",
    "l-pattern": "Left column plus bottom row",
    "plus-pattern": "Middle row plus middle column",
    "diamond-pattern": "Center plus 4 adjacent squares",
    "outer-edge": "All border squares",
    "inner-square": "3x3 square in the center",
  };

  return descriptions[pattern] || "Unknown pattern";
}

export function isCellInWinningPattern(
  row: number,
  col: number,
  winningCells?: { row: number; col: number }[],
): boolean {
  if (!winningCells) return false;
  return winningCells.some((cell) => cell.row === row && cell.col === col);
}
