const TeacherFilter = ({ teachers, selectedTeacher, onTeacherChange, favoriteCounts }) => {
  return (
    <div className="teacher-filter-container">
      <label htmlFor="teacher-select">Filtrar por Docente (ID):</label>
      <select
        id="teacher-select"
        value={selectedTeacher}
        onChange={(e) => onTeacherChange(e.target.value)}
      >
        <option value="">Todos los docentes</option>
        {teachers.map((teacherId) => (
          <option key={teacherId} value={teacherId}>
            Docente ID: {teacherId} — ({favoriteCounts[teacherId] || 0} favs)
          </option>
        ))}
      </select>
    </div>
  );
};

export default TeacherFilter;