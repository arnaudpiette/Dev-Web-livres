/* eslint-disable react/jsx-props-no-spreading, react/require-default-props */
import { forwardRef } from 'react';
import PropTypes from 'prop-types';

/** Champ de formulaire avec son libellé et son erreur, reliés pour les lecteurs d'écran. */
const Champ = forwardRef(({
  libelle, erreur = undefined, children = undefined, name, ...props
}, ref) => {
  const Balise = children ? 'select' : 'input';
  const aide = `${name}-erreur`;
  return (
    <div className="champ-texte">
      <label htmlFor={name}>{libelle}</label>
      <Balise
        ref={ref}
        id={name}
        name={name}
        aria-invalid={!!erreur}
        aria-describedby={erreur ? aide : undefined}
        {...props}
      >
        {children}
      </Balise>
      {erreur && <span id={aide} className="erreur" role="alert">{erreur.message}</span>}
    </div>
  );
});

Champ.displayName = 'Champ';
Champ.propTypes = {
  libelle: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  erreur: PropTypes.shape({ message: PropTypes.string }),
  children: PropTypes.node,
};
export default Champ;
