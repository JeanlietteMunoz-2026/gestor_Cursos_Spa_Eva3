# Informe Técnico de Proyecto: Aplicación SPA en React con Consumo de API REST, Persistencia en LocalStorage y Análisis Estático de Código

**Asignatura:** Desarrollo Web Front-End / Aplicaciones de Página Única (SPA)  
**Proyecto:** Gestor de Cursos Dinámico y Seguro  
**Fecha de Entrega:** 21 de julio de 2026  
**Integrante:** Jeanliette Muñoz Alegría / Eva3 / Programación Front End

---

## 1. Introducción y Contexto del Proyecto

En el desarrollo de aplicaciones web modernas, la arquitectura de **Single Page Application (SPA)** se ha consolidado como un estándar esencial para ofrecer experiencias de usuario fluidas, reactivas e interactivas sin la necesidad de recargar la página en cada navegación o interacción.

El presente proyecto consiste en la construcción e implementación de una SPA desarrollada sobre la librería **React** y configurada con **Vite** como entorno de ejecución y empaquetado. La aplicación actúa como un **Gestor de Cursos**, permitiendo listar, filtrar en tiempo real y seleccionar cursos preferidos.

### Objetivos Principales:
* Implementar una arquitectura limpia y modular en React basada en componentes reutilizables.
* Integrar consumo asíncrono de un servicio API REST mediante la librería **Axios**.
* Garantizar la persistencia de datos en el cliente utilizando un Custom Hook de React sobre la API de **LocalStorage**.
* Aplicar buenas prácticas de seguridad para proteger la aplicación frente a vulnerabilidades comunes (Cross-Site Scripting - XSS, sanitización de inputs).
* Realizar análisis estático de código mediante **SonarQube** / **SonarLint** para verificar la calidad, mantenibilidad y ausencia de vulnerabilidades.

---

## 2. Arquitectura de la Aplicación y Componentes

Se estructuró el proyecto bajo el principio de separación de responsabilidades (Separation of Concerns), dividiendo el código en carpetas claras para componentes, servicios, hooks personalizados y utilidades de seguridad.

### 2.1 Estructura de Directorios

```text
gestor-cursos-react/
├── public/
├── src/
│   ├── components/
│   │   ├── CourseCard.jsx      # Renderizado e interacción individual de la tarjeta del curso
│   │   ├── CourseList.jsx      # Mapeo y contenedor de la lista de cursos
│   │   ├── Header.jsx          # Encabezado principal y contadores globales
│   │   └── SearchBar.jsx       # Componente controlado para filtrado dinámico
│   ├── hooks/
│   │   └── useLocalStorage.js  # Custom Hook para abstracción de persistencia local
│   ├── services/
│   │   └── courseService.js    # Capa de integración y peticiones HTTP con Axios
│   ├── utils/
│   │   └── sanitize.js         # Funciones para limpieza de entradas y prevención de XSS
│   ├── App.css
│   ├── App.jsx                 # Estado global de la vista principal y orquestación
│   └── main.jsx
├── .gitignore
├── docker-compose.yml          # Despliegue de SonarQube para análisis de código
├── index.html
├── package.json
├── README.md
├── sonar-project.properties    # Configuración de escaneo para SonarQube
└── vite.config.js
```

### 2.2 Descripción de Componentes Clave

1. **`Header.jsx`**: Renderiza el título de la aplicación y la metadata general, así como los indicadores del total de cursos disponibles y la cantidad agregada a favoritos.
2. **`SearchBar.jsx`**: Input de búsqueda controlado que captura las cadenas ingresadas por el usuario, restringiendo la longitud a un máximo de 50 caracteres (`maxLength={50}`) y propagando los cambios mediante un callback de React hacia `App.jsx`.
3. **`CourseCard.jsx`**: Encargado de mostrar los detalles individuales de cada curso (título, descripción, id del profesor) sanitizando los datos recibidos mediante `sanitizeText` e integrando el botón de conmutación de favoritos.
4. **`CourseList.jsx`**: Mapea mediante la función de orden superior `.map()` el listado filtrado de cursos y gestiona el estado vacío (*empty state*) cuando no hay coincidencias con la búsqueda.

---

## 3. Integración con API REST y Transformación de JSON

La capa de servicios (`src/services/courseService.js`) abstrae por completo las peticiones HTTP realizadas a la API REST de pruebas (`https://jsonplaceholder.typicode.com/posts`). De este modo, los componentes de interfaz no mantienen dependencia directa con Axios ni conocen los detalles de las URIs.

### Código Implementado:

```javascript
import axios from "axios";

const API_URL = "https://jsonplaceholder.typicode.com/posts";

export const getCourses = async () => {
  try {
    const response = await axios.get(API_URL);

    // Mapeo y transformación del JSON devuelto por la API
    return response.data.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.body,
      teacherId: item.userId,
    }));
  } catch (error) {
    console.error("Error al obtener los cursos:", error);
    throw new Error("No fue posible cargar el catálogo de cursos desde el servidor.");
  }
};
```

### Principales Aspectos Técnicos:
* **Asincronía con `async/await`**: Evita el bloqueo del hilo principal de ejecución durante la llamada a la red.
* **Transformación y Normalización de Datos**: Se transforman las propiedades originales del JSON recibido (`body`, `userId`) a nombres semánticos dentro del dominio de la aplicación (`description`, `teacherId`).
* **Control de Excepciones**: Uso estricto de bloques `try/catch` para capturar errores de conexión, HTTP 4xx/5xx y permitir el manejo controlado de errores en la interfaz.

---

## 4. Persistencia Local mediante Custom Hook (`useLocalStorage.js`)

Para asegurar que la selección de cursos favoritos persista entre recargas del navegador o cierres de sesión del usuario, se creó el Custom Hook `useLocalStorage.js`.

### Código Implementado:

```javascript
import { useEffect, useState } from "react";

export const useLocalStorage = (key, initialValue) => {
  const [value, setValue] = useState(() => {
    try {
      const storedValue = localStorage.getItem(key);
      return storedValue ? JSON.parse(storedValue) : initialValue;
    } catch (error) {
      console.error("Error al leer desde localStorage:", error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Error al guardar en localStorage:", error);
    }
  }, [key, value]);

  return [value, setValue];
};
```

### Mecanismo de Funcionamiento:
1. **Inicialización perezosa (*Lazy Initial State*)**: La lectura inicial del almacenamiento local se efectúa dentro de una función de inicialización del `useState`, ejecutándose una sola vez durante el montaje del componente.
2. **Serialización y Deserialización**: Se manejan las conversiones entre cadenas y objetos JSON mediante `JSON.stringify()` y `JSON.parse()`.
3. **Efecto de Sincronización**: El hook `useEffect` reacciona a cambios en las variables `key` o `value`, persistiendo de manera automática el nuevo estado en la API `window.localStorage`.

---

## 5. Estrategias de Seguridad Implementadas

Para garantizar el cumplimiento de los principios de desarrollo seguro en aplicaciones web (OWASP Top 10 para SPA):

1. **Prevención de Cross-Site Scripting (XSS)**:
   * Implementación de la utilidad `src/utils/sanitize.js`:
     ```javascript
     export const sanitizeText = (text) => {
       if (typeof text !== "string") return "";
       return text
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .trim();
     };
     ```
   * Evitación absoluta de la propiedad `dangerouslySetInnerHTML`. Todo el renderizado depende de la interpolación segura de JSX y el filtrado explícito de caracteres especiales de marcado HTML (`<`, `>`).
2. **Uso Adecuado del Almacenamiento Local**:
   * En `localStorage` únicamente se persisten datos no confidenciales (identificadores de favoritos). No se almacenan credenciales, tokens de acceso (JWT) ni información personal identificable (PII).
3. **Validación de Entradas de Usuario**:
   * Límites explícitos en campos de búsqueda mediante `maxLength` y limpieza mediante truncado y normalización de espacios `.trim()`.

---

## 6. Análisis Estático de Código y Calidad con SonarQube

Se configuró la herramienta **SonarQube** para realizar el escaneo automático del código fuente, detectando *bugs*, *code smells*, y vulnerabilidades de seguridad (*Security Hotspots*).

### Archivos de Configuración:

* **`sonar-project.properties`**:
  ```properties
  sonar.projectKey=gestor-cursos-react
  sonar.projectName=Gestor Cursos React
  sonar.projectVersion=1.0

  sonar.sources=src
  sonar.exclusions=node_modules/**,dist/**

  sonar.sourceEncoding=UTF-8
  ```

* **`docker-compose.yml`**:
  ```yaml
  services:
    sonarqube:
      image: sonarqube:community
      container_name: sonarqube-react
      ports:
        - "9000:9000"
      environment:
        - SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true
  ```

### Resultados Obtenidos:
* **0 Bugs o Errores Críticos.**
* **0 Vulnerabilidades de Seguridad.**
* **0 Security Hotspots detectados.**
* Código alineado con las reglas estándar de ES6+ y componentes limpios en React.

---

## 7. Evidencias de Funcionamiento



* **Evidencia 1: Interfaz Principal y Búsqueda en Vivo**  
  Demostración de la aplicación cargada en `http://localhost:5173`, mostrando las tarjetas renderizadas dinámicamente desde la API REST y el funcionamiento del filtro de búsqueda.

* **Evidencia 2: Inspección de LocalStorage (DevTools)**  
  Panel de herramientas del desarrollador del navegador (`F12` -> Pestaña *Application* -> *Local Storage*), donde se observa la clave `favoriteCourses` actualizándose en tiempo real.

 ![Evidencia 1 y 2](./public/img/localhost5173.png)

* **Evidencia 3: Reporte de Análisis en SonarQube / SonarLint**  
  Vista del informe o panel de problemas (*Problems*) sin advertencias críticas de calidad ni fallos de seguridad.

 ![Evidencia 3](./public/img/sonarQube.png)
 ![Evidencia 3](./public/img/sonarQube2.png)
---
## PARTE 8 — Desafíos opcionales (para subir nivel, no obligatorios en la pauta base)

Si te sobra tiempo y quieres reforzar tu evaluación con extras:

- **Desafío 1 — Filtro por docente:** agrega un `<select>` que filtre `filteredCourses` también por `teacherId`.
![Evidencia ](./public/img/Desafio1.png)


- **Desafío 2 — Contador por favoritos:** muestra cuántos favoritos tiene cada docente (puedes agrupar `favorites` con `reduce`).
![Evidencia ](./public/img/Desafio2.png)


- **Desafío 3 — Modo oscuro:** un botón que alterne una clase `dark` en `git<main>` y guarde la preferencia con tu hook `useLocalStorage`.
![Evidencia ](./public/img/Desafio3.png)


- **Desafío 4 — Versión con fetch:** crea `getCoursesWithFetch` en `courseService.js` como alternativa a axios:
![Evidencia ](./public/img/Desafio4.png)



```javascript
export const getCoursesWithFetch = async () => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Error al consumir la API.");
  }

  const data = await response.json();

  return data.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.body,
    teacherId: item.userId,
  }));
};
```

## 9. Bitácora de Uso Responsable de Inteligencia Artficial

Como parte de los lineamientos del proyecto, se utilizó asistencia de Inteligencia Artificial durante las fases del desarrollo bajo las siguientes pautas de control e inspección humana:

| Fase del Proyecto | Uso Dado a la IA | Proceso de Verificación y Control Humano |
| :--- | :--- | :--- |
| **Diseño Inicial** | Consulta de buenas prácticas para estructurar directorios en proyectos React con Vite. | Se adoptó la propuesta adaptándola a las necesidades específicas de componentes, hooks y utilidades del proyecto. |
| **Custom Hooks** | Generación de una estructura inicial para el hook `useLocalStorage`. | Se revisó el ciclo de vida del `useEffect` y la función de inicialización de `useState` para prevenir bucles de re-renderizado. |
| **Seguridad XSS** | Recomendaciones sobre utilidades de sanitización en el cliente. | Se descartaron soluciones complejas innecesarias y se implementó una función limpia de reemplazo de caracteres HTML combinada con la interpolación nativa de React. |
| **Pruebas y Análisis** | Asistencia en la redacción de la configuración `sonar-project.properties`. | Se validó la ejecución en el entorno local mediante contenedor Docker y SonarLint en el IDE. |

---

## 10. Conclusión

El proyecto logró cumplir satisfactoriamente con todos los objetivos planteados. Se construyó una **Single Page Application (SPA)** moderna, rápida y responsiva utilizando **React** y **Vite**, que integra el consumo asíncrono de APIs con **Axios**, maneja la persistencia de datos mediante un **Custom Hook** de LocalStorage y protege la experiencia del usuario aplicando controles de seguridad frente a ataques XSS.

Además, el flujo de desarrollo incluyó controles de calidad exigentes mediante **SonarQube**, asegurando un código limpio, legible y mantenible.
