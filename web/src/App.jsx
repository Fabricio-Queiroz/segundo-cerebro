import { useCallback, useEffect, useState } from 'react';

const API = '/api/notas';

// extrai #tags do texto digitado (ex.: "ideia sobre #ia e #automacao")
function extrairTags(texto) {
  const achadas = texto.match(/#([\p{L}0-9_-]+)/gu) || [];
  return [...new Set(achadas.map((t) => t.slice(1).toLowerCase()))];
}

export default function App() {
  const [notas, setNotas] = useState([]);
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (q = '') => {
    setCarregando(true);
    setErro('');
    try {
      const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;
      const r = await fetch(url);
      if (!r.ok) throw new Error('falha');
      setNotas(await r.json());
    } catch {
      setErro('Não consegui falar com a API. O servidor (porta 3001) está rodando?');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function guardar(e) {
    e.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo) return;
    try {
      const r = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conteudo, tags: extrairTags(conteudo) }),
      });
      if (!r.ok) throw new Error('falha');
      setTexto('');
      carregar(busca);
    } catch {
      setErro('Não consegui guardar a nota.');
    }
  }

  async function apagar(id) {
    try {
      const r = await fetch(`${API}/${id}`, { method: 'DELETE' });
      if (!r.ok) throw new Error('falha');
      setNotas((n) => n.filter((x) => x.id !== id));
    } catch {
      setErro('Não consegui apagar a nota.');
    }
  }

  function onBusca(e) {
    const v = e.target.value;
    setBusca(v);
    carregar(v);
  }

  return (
    <div className="wrap">
      <header>
        <h1>🧠 Segundo Cérebro</h1>
        <p className="sub">
          Jogue uma ideia aqui. Use <code>#tags</code> para organizar. O Claude
          também acessa estas notas via MCP.
        </p>
      </header>

      <form className="entrada" onSubmit={guardar}>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="O que você não quer esquecer? Ex.: Ideia de projeto sobre #ia e #automacao…"
          rows={3}
        />
        <button type="submit" disabled={!texto.trim()}>
          Guardar
        </button>
      </form>

      <input
        className="busca"
        value={busca}
        onChange={onBusca}
        placeholder="🔎 Buscar nas suas notas…"
      />

      {erro && <div className="aviso erro">{erro}</div>}
      {carregando && <div className="aviso">Carregando…</div>}
      {!carregando && !erro && notas.length === 0 && (
        <div className="aviso">Nenhuma nota ainda. Guarde a primeira acima. ☝️</div>
      )}

      <ul className="lista">
        {notas.map((n) => (
          <li key={n.id} className="nota">
            <p className="conteudo">{n.conteudo}</p>
            <div className="rodape">
              <div className="tags">
                {(n.tags || []).map((t) => (
                  <span key={t} className="tag">#{t}</span>
                ))}
              </div>
              <div className="meta">
                <time>{new Date(n.created_at).toLocaleString('pt-BR')}</time>
                <button
                  className="apagar"
                  onClick={() => apagar(n.id)}
                  aria-label="Apagar nota"
                  title="Apagar"
                >
                  ✕
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <footer>Segundo Cérebro · Node + React + Neon + MCP + n8n</footer>
    </div>
  );
}
