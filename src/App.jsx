import { useEffect, useMemo, useState } from "react";
import "./App.css";

import Header from "./components/Header";
import SearchBar from "./components/SearchBar";
import CourseList from "./components/CourseList";
import TeacherFilter from "./components/TeacherFilter"; // Desafío 1

import { getCourses, getCoursesWithFetch } from "./services/courseService"; // Desafío 4
import { useLocalStorage } from "./hooks/useLocalStorage";

function App() {
  const [courses, setCourses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(""); // Desafío 1
  const [favorites, setFavorites] = useLocalStorage("favoriteCourses", []);
  const [isDarkMode, setIsDarkMode] = useLocalStorage("themeDarkMode", false); // Desafío 3
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cargar cursos (se puede alternar entre getCourses o getCoursesWithFetch)
  const loadCourses = async () => {
    try {
      setLoading(true);
      setError("");
      
      // Puedes usar getCourses() (Axios) o getCoursesWithFetch() (Desafío 4)
      const data = await getCoursesWithFetch(); 
      setCourses(data);
    } catch (error) {
      setError(error.message || "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  // Aplicar o quitar la clase del Modo Oscuro al body (Desafío 3)
  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add("dark-mode");
    } else {
      document.body.classList.remove("dark-mode");
    }
  }, [isDarkMode]);

  // Lista de docentes únicos obtenidos de los cursos
  const teachers = useMemo(() => {
    const teacherIds = courses.map((course) => course.teacherId);
    return [...new Set(teacherIds)];
  }, [courses]);

  // Desafío 2: Contador de favoritos agrupados por cada docente
  const favoriteCountsByTeacher = useMemo(() => {
    return favorites.reduce((acc, course) => {
      acc[course.teacherId] = (acc[course.teacherId] || 0) + 1;
      return acc;
    }, {});
  }, [favorites]);

  // Filtrar cursos por texto Y por docente seleccionado (Desafío 1)
  const filteredCourses = useMemo(() => {
    const normalizedSearch = searchTerm.toLowerCase().trim();

    return courses.filter((course) => {
      const matchesSearch = course.title.toLowerCase().includes(normalizedSearch);
      const matchesTeacher = selectedTeacher
        ? course.teacherId === Number(selectedTeacher)
        : true;

      return matchesSearch && matchesTeacher;
    });
  }, [courses, searchTerm, selectedTeacher]);

  const handleToggleFavorite = (course) => {
    const exists = favorites.some((fav) => fav.id === course.id);

    if (exists) {
      const updatedFavorites = favorites.filter((fav) => fav.id !== course.id);
      setFavorites(updatedFavorites);
      return;
    }

    setFavorites([...favorites, course]);
  };

  return (
    <main className="app">
      <Header />

      <button
        type="button"
        className="btn-theme"
        onClick={() => setIsDarkMode(!isDarkMode)}
      >
        {isDarkMode ? "☀️ Modo Claro" : "🌙 Modo Oscuro"}
      </button>

      <section className="summary" style={{ marginTop: "16px" }}>
        <p>Total de cursos: {courses.length}</p>
        <p>Favoritos guardados: {favorites.length}</p>
      </section>

      <SearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />

      {/* Componente del Desafío 1 y 2 */}
      <TeacherFilter
        teachers={teachers}
        selectedTeacher={selectedTeacher}
        onTeacherChange={setSelectedTeacher}
        favoriteCounts={favoriteCountsByTeacher}
      />

      {loading && <p className="message">Cargando cursos...</p>}

      {error && (
        <div className="error">
          <p>{error}</p>
          <button type="button" onClick={loadCourses}>
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && (
        <CourseList
          courses={filteredCourses}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
        />
      )}
    </main>
  );
}

export default App;