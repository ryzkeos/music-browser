import { Navigate, Route, Routes } from 'react-router-dom';
import { BrowseLayout } from './components/browse_layout';
import { AlbumPage } from './pages/album_page';
import { ArtistPage } from './pages/artist_page';
import { ArtistsPage } from './pages/artists_page';
import { AuthPage } from './pages/auth_page';
import { CoverPage } from './pages/cover_page';
import { GenresPage } from './pages/genres_page';
import { ImportPage } from './pages/import_page';
import { LyricsPage } from './pages/lyrics_page';
import { NotFoundPage } from './pages/not_found_page';
import { SearchPage } from './pages/search_page';
import { SongPage } from './pages/song_page';
import { UsersPage } from './pages/users_page';
import { ProfilePage } from './pages/profile_page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CoverPage />} />
      <Route element={<BrowseLayout />}>
        <Route path="browse" element={<GenresPage />} />
        <Route path="genres/:genre_id" element={<ArtistsPage />} />
        <Route path="artists/:artist_id" element={<ArtistPage />} />
        <Route path="albums/:album_id" element={<AlbumPage />} />
        <Route path="songs/:song_id" element={<SongPage />} />
        <Route path="songs/:song_id/lyrics" element={<LyricsPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />
        <Route path="import" element={<ImportPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="admin" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
