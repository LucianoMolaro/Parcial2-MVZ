import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { AuthProvider } from "./context/AuthContext";
import { WebSocketProvider } from "./context/WebSocketContext";
import { CarritoProvider } from "./context/CarritoContext";
import { FeedbackProvider } from "./context/FeedbackContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById("root")!).render(
    <BrowserRouter>
        <QueryClientProvider client={queryClient}>
            <FeedbackProvider>
                <AuthProvider>
                    <WebSocketProvider>
                        <CarritoProvider>
                            <App />
                        </CarritoProvider>
                    </WebSocketProvider>
                </AuthProvider>
            </FeedbackProvider>
        </QueryClientProvider>
    </BrowserRouter>
);
