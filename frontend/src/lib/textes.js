const uneDecimale = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const moyenneCourte = (book) => (book.ratingsCount ? `${uneDecimale.format(book.averageRating)} / 5` : 'Pas encore de note');

export function moyenneLongue({ averageRating, ratingsCount }) {
  if (!ratingsCount) return 'Pas encore de note';
  return `${uneDecimale.format(averageRating)} sur ${ratingsCount} ${ratingsCount > 1 ? 'notes' : 'note'}`;
}
