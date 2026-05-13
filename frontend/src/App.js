import logo from "./logo.svg";
import "./App.css";

function App() {
  return (
    <div className="App container mx-auto p-4 bg-gray-100 min-h-screen   ">
      <header className="App-header mb-4 bg-green-500 text-white p-4 rounded">
        <img src={logo} className="App-logo" alt="logo" />
        <p>
          Edit <code>src/App.js</code> and save to reload.
        </p>
        <a
          className="App-link"
          href="https://reactjs.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn React
        </a>
      </header>
    </div>
  );
}

export default App;
