import {
  BrowserRouter, Navigate, Outlet, Route, Routes, useLocation,
} from 'react-router-dom';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import ScrollToTop from './components/ScrollToTop/ScrollToTop';
import { INFORMATIONS } from './lib/informations';
import { SessionProvider, useSession } from './lib/SessionContext';
import AddBook from './pages/AddBook/AddBook';
import Grimoire from './pages/Grimoire/Grimoire';
import Home from './pages/Home/Home';
import Informations from './pages/Informations/Informations';
import Introuvable from './pages/Introuvable';
import SignIn from './pages/SignIn/SignIn';
import UpdateBook from './pages/updateBook/UpdateBook';
import { APP_ROUTES } from './utils/constants';

/** Pages réservées : on revient ici après la connexion. */
function AvecCompte() {
  const { user } = useSession();
  const { pathname, search } = useLocation();
  if (!user) return <Navigate to={APP_ROUTES.SIGN_IN} state={{ retour: `${pathname}${search}` }} replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ScrollToTop />
        <Header />
        <Routes>
          {/* Une seule page pour les deux adresses : le livre s'ouvre par-dessus. */}
          <Route element={<Home />}>
            <Route path={APP_ROUTES.HOME} element={null} />
            <Route path={APP_ROUTES.BOOK} element={null} />
          </Route>
          <Route path={APP_ROUTES.SIGN_IN} element={<SignIn key="connexion" />} />
          <Route path={APP_ROUTES.SIGN_UP} element={<SignIn key="inscription" inscription />} />
          <Route element={<AvecCompte />}>
            <Route element={<Grimoire />}>
              <Route path={APP_ROUTES.GRIMOIRE} element={null} />
              <Route path={APP_ROUTES.GRIMOIRE_BOOK} element={null} />
            </Route>
            <Route path={APP_ROUTES.ADD_BOOK} element={<AddBook />} />
            <Route path={APP_ROUTES.UPDATE_BOOK} element={<UpdateBook />} />
          </Route>
          {INFORMATIONS.map(({ chemin }) => (
            <Route key={chemin} path={chemin} element={<Informations chemin={chemin} />} />
          ))}
          <Route path="*" element={<Introuvable />} />
        </Routes>
        <Footer />
      </BrowserRouter>
    </SessionProvider>
  );
}
