/* eslint-disable react/jsx-props-no-spreading */
import { useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { enregistrerLivre } from '../../../lib/api';

const FORMATS = ['image/jpeg', 'image/png', 'image/webp'];
const anneeMax = new Date().getFullYear() + 1;

function verifierImage([fichier], requise) {
  if (!fichier) return requise ? 'Ajoutez une image de couverture.' : true;
  if (!FORMATS.includes(fichier.type)) return 'Utilisez une image JPEG, PNG ou WebP.';
  return fichier.size <= 5 * 1024 * 1024 || 'L’image dépasse 5 Mo.';
}

/** Saisie d'un livre. La recherche Open Library arrive à l'étape 6. */
export default function BookForm({ book = null }) {
  const navigate = useNavigate();
  const [erreur, setErreur] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      title: book?.title, author: book?.author, year: book?.year, genre: book?.genre,
    },
  });

  const envoyer = async ({ file, ...livre }) => {
    setErreur('');
    try {
      await enregistrerLivre({ ...livre, image: file[0] }, book?.id);
      navigate(book ? `/livre/${book.id}` : '/?tri=recent');
    } catch (e) {
      setErreur(e.statut === 401 ? 'Votre session a expiré. Reconnectez-vous pour enregistrer ce livre.' : e.message);
    }
  };

  const champ = (nom, libelle, options, type = 'text') => (
    <label htmlFor={nom}>
      {libelle}
      <input id={nom} type={type} aria-invalid={!!errors[nom]} {...register(nom, { required: 'Ce champ est nécessaire.', ...options })} />
      {errors[nom] && <span className="erreur" role="alert">{errors[nom].message}</span>}
    </label>
  );

  return (
    <form className="formulaire" onSubmit={handleSubmit(envoyer)} noValidate>
      {champ('title', 'Titre')}
      {champ('author', 'Auteur')}
      {champ('year', 'Année de publication', {
        valueAsNumber: true, max: { value: anneeMax, message: 'Vérifiez l’année.' }, validate: (v) => Number.isInteger(v) || 'Vérifiez l’année.',
      }, 'number')}
      {champ('genre', 'Genre')}
      <label htmlFor="file">
        {book ? 'Changer la couverture' : 'Couverture'}
        <input id="file" type="file" accept={FORMATS.join(',')} {...register('file', { validate: (f) => verifierImage(f, !book) })} />
        {errors.file && <span className="erreur" role="alert">{errors.file.message}</span>}
      </label>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <button className="button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement…' : 'Enregistrer'}</button>
    </form>
  );
}

BookForm.propTypes = {
  book: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string,
    author: PropTypes.string,
    year: PropTypes.number,
    genre: PropTypes.string,
  }),
};
