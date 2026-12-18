
import { useEffect, useState } from "react";
import { checkBackend } from "./Services/api";

function App() {
  const [status, setStatus] = useState("Checking backend...");
  
  useEffect(() => {
    checkBackend()
      .then((data) => {
        setStatus(data.status);
      })
      .catch(() => {
        setStatus("Backend connection failed");
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-4xl font-bold text-blue-600">
        TokenWise
      </h1>

      <p className="mt-4 text-lg">
        Backend Status: {status}
      </p>
    </div>
  );
}

export default App;
