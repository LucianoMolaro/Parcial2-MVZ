const BASE_URL = "http://localhost:8000";

interface BaseApiOptions extends RequestInit {
    params?: object;
}

export const baseApi = async (endpoint: string, options: BaseApiOptions = {}) => {

    const { params, ...fetchOptions } = options;

    let url = `${BASE_URL}${endpoint}`;
    if (params) {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                searchParams.append(key, String(value));
            }
        });
        const queryString = searchParams.toString();
        if (queryString) {
            url += `?${queryString}`;
        }
    }

    const configuracion: RequestInit = {
        credentials: "include",
        ...fetchOptions,
        headers: {
            ...(fetchOptions.body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" }),
            ...fetchOptions.headers,
        },
    };
    try{
        const res = await fetch(url, configuracion);

        if (!res.ok) {
            let mensaje = "Ocurrió un error al realizar la operación.";

            try {
                const error = await res.json();

                if (typeof error.detail === "string") {
                    mensaje = error.detail;
                }

            } catch {

            }

            throw new Error(mensaje);
        }

        if (res.status === 204) {
            return;
        }
        
        return res.json()
    }catch (error) {
        if (error instanceof TypeError) {
            throw new Error("No se pudo conectar con el servidor.");
        }

        throw error;
    }
};
