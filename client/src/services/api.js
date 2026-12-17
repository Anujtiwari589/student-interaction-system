
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    headers: {
        "Content-Type": "application/json"
    },
    timeout: 10000
});

// Attach JWT to protected API requests

api.interceptors.request.use(
    (config) => {
        const token = sessionStorage.getItem("vibemeta_token");

        if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
}

        // Allow browser to set multipart boundary for file uploads
        if (config.data instanceof FormData) {
            config.headers.delete("Content-Type");
        }

        return config;
    },
    (error) => Promise.reject(error)
);


// Handle common API errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (!error.response) {
            error.message = "Unable to connect to VibeMeta server.";
        }

        return Promise.reject(error);
    }
);

export default api;
