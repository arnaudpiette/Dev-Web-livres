import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import ScrollToTop from './components/ScrollToTop/ScrollToTop';
import AddBook from './pages/AddBook/AddBook';
import Grimoire from './pages/Grimoire/Grimoire';
import Home from './pages/Home/Home';
import Introuvable from './pages/Introuvable';
import SignIn from './pages/SignIn/SignIn';
import UpdateBook from './pages/updateBook/UpdateBook';
import { garderSession, lireSession, oublierSession } from './lib/session';
import { APP_ROUTES } from './utils/constants';

export default function App() {
  const [user, setUser] = useState(lireSession);
  const connecter = (session) => { garderSession(session); setUser(session); };
  const deconnecter = () => { oublierSession(); setUser(null); };

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Header connecte={!!user} onDeconnexion={deconnecter} />
      <Routes>
        {/* Une seule page pour les deux adresses : le livre s'ouvre par-dessus le catalogue. */}
        <Route element={<Home userId={user?.userId} />}>
          <Route path={APP_ROUTES.HOME} element={null} />
          <Route path={APP_ROUTES.BOOK} element={null} />
        </Route>
        <Route path={APP_ROUTES.GRIMOIRE} element={<Grimoire connecte={!!user} />} />
        <Route path={APP_ROUTES.SIGN_IN} element={<SignIn connecte={!!user} onConnexion={connecter} />} />
        <Route path={APP_ROUTES.ADD_BOOK} element={<AddBook connecte={!!user} />} />
        <Route path={APP_ROUTES.UPDATE_BOOK} element={<UpdateBook connecte={!!user} />} />
        <Route path="*" element={<Introuvable />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}
