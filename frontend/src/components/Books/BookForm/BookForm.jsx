/* eslint-disable react/jsx-props-no-spreading */
import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Champ from '../../Champ';
import Livre from '../../Livre/Livre';
import { enregistrerLivre, lireGenres } from '../../../lib/api';
import { garderBrouillon, oublierBrouillon } from '../../../lib/brouillon';
import { chercherCouverture, useCouverture } from '../../../lib/couvertures';
import { useSession } from '../../../lib/SessionContext';
import styles from './BookForm.module.css';

const FORMATS = ['image/jpeg', 'image/png', 'image/webp'];
const ANNEE_MAX = new Date().getFullYear() + 1;
const REQUIS = { required: 'Ce champ est nécessaire.' };
const REGLES_ANNEE = {
  required: 'Indiquez l’année.',
  validate: (v) => (/^-?\d{1,4}$/.test(String(v).trim()) && Number(v) <= ANNEE_MAX) || 'Vérifiez l’année.',
};

function verifierImage(fichiers) {
  const fichier = fichiers?.[0];
  if (!fichier) return true;
  if (!FORMATS.includes(fichier.type)) return 'Utilisez une image JPEG, PNG ou WebP.';
  return fichier.size <= 5 * 1024 * 1024 || 'L’image dépasse 5 Mo.';
}

/**
 * Ajoute un livre, ou modifie `book` s'il existe déjà. `depart` : valeurs préremplies.
 * `onTitre` est prévenu à chaque frappe dans le titre.
 */
export default function BookForm({ book = undefined, depart = {}, onTitre = undefined }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { expirer } = useSession();
  const [genres, setGenres] = useState([]);
  const [erreur, setErreur] = useState(null);
  const initial = book ?? depart;
  const couverture = useCouverture(book ? null : depart);
  const imageUrl = initial.imageUrl ?? couverture?.imageUrl;
  const {
    register, handleSubmit, watch, setValue, getValues, formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: initial.title ?? '', author: initial.author ?? '', year: initial.year ?? '', genre: initial.genre ?? '',
    },
  });

  useEffect(() => {
    const controle = new AbortController();
    lireGenres(controle.signal)
      .then(({ tous }) => setGenres(tous))
      .catch((e) => { if (e.name !== 'AbortError') setErreur({ message: 'La liste des genres n’a pas pu être chargée. Rechargez la page.' }); });
    return () => controle.abort();
  }, []);
  // La liste arrive après le formulaire : on y repose le genre déjà connu.
  useEffect(() => { if (genres.length) setValue('genre', getValues('genre') || initial.genre || ''); }, [genres, setValue, getValues, initial.genre]);

  const [title, author, fichiers] = watch(['title', 'author', 'file']);
  useEffect(() => { onTitre?.(title); }, [onTitre, title]);
  const fichier = verifierImage(fichiers) === true ? fichiers?.[0] : null;
  const apercu = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier]);
  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu); }, [apercu]);

  const envoyer = async ({ file, ...livre }) => {
    setErreur(null);
    const envoi = { ...livre, year: Number(livre.year), image: file?.[0] };
    if (!envoi.image && !imageUrl && !book && depart.notices) {
      // Envoyé avant que la couverture soit arrivée : on l'attend.
      envoi.image = (await chercherCouverture(depart.notices, new AbortController().signal))?.image;
    } else if (!envoi.image) envoi.image = couverture?.image;
    if (!envoi.image && depart.coverId) envoi.coverId = depart.coverId;
    try {
      const { id } = await enregistrerLivre(envoi, book?.id);
      oublierBrouillon();
      navigate(`/livre/${id}`, { replace: true });
    } catch (e) {
      if (e.statut === 401) {
        garderBrouillon(pathname, { ...depart, ...livre });
        expirer();
        return;
      }
      setErreur({ message: e.message, book: e.corps?.book });
    }
  };

  return (
    <div className={styles.cadre}>
      <div className={styles.apercu}>
        <Livre book={{ title: title || 'Titre', author: author || 'Auteur', imageUrl: apercu ?? imageUrl }} />
      </div>
      <form className="formulaire" onSubmit={handleSubmit(envoyer)} noValidate>
        <Champ libelle="Titre" maxLength={200} autoComplete="off" erreur={errors.title} {...register('title', REQUIS)} />
        <Champ libelle="Auteur" maxLength={120} autoComplete="off" erreur={errors.author} {...register('author', REQUIS)} />
        <Champ libelle="Année de parution" inputMode="numeric" autoComplete="off" erreur={errors.year} {...register('year', REGLES_ANNEE)} />
        <Champ libelle="Genre" erreur={errors.genre} {...register('genre', { required: 'Choisissez un genre.' })}>
          <option value="">Choisir</option>
          {genres.map((g) => <option key={g}>{g}</option>)}
        </Champ>
        <Champ
          libelle={imageUrl ? 'Changer la couverture (facultatif)' : 'Couverture (facultatif)'}
          type="file"
          accept={FORMATS.join(',')}
          erreur={errors.file}
          {...register('file', { validate: verifierImage })}
        />
        {erreur && (
          <p className="erreur" role="alert">
            {erreur.message}
            {erreur.book && (
            <>
              {' '}
              <Link to={`/livre/${erreur.book.id}`}>L’ouvrir</Link>
            </>
            )}
          </p>
        )}
        <button className="button" type="submit" disabled={isSubmitting}>
          {isSubmitting && 'Enregistrement…'}
          {!isSubmitting && (book ? 'Enregistrer' : 'Ajouter ce livre')}
        </button>
      </form>
    </div>
  );
}

const valeurs = PropTypes.shape({
  id: PropTypes.string,
  title: PropTypes.string,
  author: PropTypes.string,
  year: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  genre: PropTypes.string,
  imageUrl: PropTypes.string,
  coverId: PropTypes.number,
  notices: PropTypes.arrayOf(PropTypes.shape({ ark: PropTypes.string, isbn: PropTypes.string })),
});
BookForm.propTypes = { book: valeurs, depart: valeurs, onTitre: PropTypes.func };
