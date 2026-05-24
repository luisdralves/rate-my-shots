const K = 32;

/**
 * Calculate new Elo ratings after a match.
 * Returns the new ratings for both players.
 */
export function calculateElo(
  winnerElo: number,
  loserElo: number,
): { newWinnerElo: number; newLoserElo: number } {
  const expectedWinner = 1 / (1 + 10 ** ((loserElo - winnerElo) / 400));
  const expectedLoser = 1 - expectedWinner;

  return {
    newWinnerElo: winnerElo + K * (1 - expectedWinner),
    newLoserElo: loserElo + K * (0 - expectedLoser),
  };
}
