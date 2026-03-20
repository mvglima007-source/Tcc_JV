import React, { useState, useRef, useEffect } from 'react'
import Starfield from './Starfield';
import BlackStarfield from './BlackStarfield';
import './App.css'
import ImgDark from "./Images/LogiQSyncDark.png"
import ImgLight from "./Images/LogiQSyncLight.png"
import LoadingImg from "./Images/loading.png"


export default function App() {

    async function sendPrompt() {
        const promptText = "Qual seria a melhor estrategia para melhorar?";

        setMessages(prev => [
            ...prev,
            { role: "user", content: promptText }
        ]);

        const response = await fetch("http://192.168.3.179:3000/sendPrompt", {
            method: "POST",
            body: JSON.stringify({ prompt: promptText }),
            headers: {
                "Content-Type": "application/json",
                "NumberChat": localStorage.getItem('chatId')
            }
        });

        const data = await response.json();

        function extractJSON(raw) {
            if (!raw) throw new Error("Resposta vazia");

            const match = raw.match(/\{[\s\S]*\}/);

            if (!match) {
                console.error("Resposta inválida:", raw);
                throw new Error("JSON não encontrado");
            }

            return JSON.parse(match[0]);
        }

        try {
            const parsed = extractJSON(data.responseGemini);

            setMessages(prev => [
                ...prev,
                {
                    role: "assistant",
                    content: parsed.resposta
                }
            ]);

        } catch (err) {
            console.error("Erro ao fazer parse:", err);
        }
    }

    const [analiseExistente, setAnaliseExistente] = useState(false);
    useEffect(() => {
        async function verificarChat() {
            try {
                const response = await fetch("http://192.168.3.179:3000/getChat", {
                    method: "GET",
                    headers: {
                        "NumberChat": localStorage.getItem('chatId')
                    }
                });

                if (!response.ok) {
                    console.warn("Servidor retornou erro:", response.status);
                    setAnaliseExistente(false);
                    setShowDashboard(false);
                    return;
                }

                const data = await response.json();

                setAnaliseExistente(true);
                setShowDashboard(true);

                const resolvedMatch = data.match ?? data.responseGemini?.match_score ?? "--";
                const resolvedResumo = data.resumo ?? data.responseGemini?.resumo ?? "";
                setMatch(resolvedMatch);
                setResultado(resolvedResumo);

            } catch (error) {
                console.error("Erro ao verificar chat:", error);
                setAnaliseExistente(false);
                setShowDashboard(false);
            }
        }

        verificarChat();
    }, []);
    function ResetarChat() {
        localStorage.removeItem('chatId');
        setAnaliseExistente(false);
        setShowDashboard(false);
    }



    const loadingMessages = [
        "Analisando currículo...",
        "Comparando com requisitos...",
        "Processando resultados...",
        "Finalizando análise..."
    ]

    const [isDarkMode, setIsDarkMode] = useState(true)

    const [arquivo, setArquivo] = useState(null)
    const [fileName, setFileName] = useState('Nenhum arquivo selecionado')
    const [hasFile, setHasFile] = useState(false)
    const fileInputRef = useRef(null)

    const [vaga, setVaga] = useState("")
    const [resultado, setResultado] = useState("")
    const [match, setMatch] = useState("--")
    const [errorMessage, setErrorMessage] = useState("")

    const [messages, setMessages] = useState([]);

    // Estado de carregamento (loading)
    const [loading, setLoading] = useState(false)
    const [loadingStage, setLoadingStage] = useState(0)

    // NOVO ESTADO: Controla qual tela está visível
    const [showDashboard, setShowDashboard] = useState(false)



    const toggleTheme = () => {
        setIsDarkMode(!isDarkMode)
    }
    // Efeito para animar as etapas de loading
    React.useEffect(() => {
        if (!loading) return

        const interval = setInterval(() => {
            setLoadingStage(prev => (prev + 1) % loadingMessages.length)
        }, 1500)

        return () => clearInterval(interval)
    }, [loading, loadingMessages.length])

    const handleFileChange = (e) => {
        const file = e.target.files[0]

        const validTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ]

        if (file && !validTypes.includes(file.type)) {
            setErrorMessage('Por favor, selecione um arquivo PDF ou DOCX.')
            e.target.value = ''
            setFileName('Nenhum arquivo selecionado')
            setHasFile(false)
            setArquivo(null)
            return
        }

        if (file) {
            setFileName(file.name)
            setHasFile(true)
            setArquivo(file)
            setErrorMessage('')
        } else {
            setFileName('Nenhum arquivo selecionado')
            setHasFile(false)
            setArquivo(null)
        }
    }

    const handleFileButtonClick = () => {
        fileInputRef.current?.click()
    }

    const handleRemoveFile = () => {
        setArquivo(null)
        setFileName('Nenhum arquivo selecionado')
        setHasFile(false)
        setErrorMessage('')
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    async function enviarDados() {
        if (!arquivo) {
            setErrorMessage("Por favor, coloque o arquivo.");
            return;
        }
        if (!vaga) {
            setErrorMessage("Por favor, insira a descrição da vaga.");
            return;
        }

        setErrorMessage("");
        setLoading(true);
        setLoadingStage(0);


        const formData = new FormData();
        formData.append("portifolio", arquivo);
        formData.append("descVaga", vaga);


        try {
            const response = await fetch("http://192.168.3.179:3000/sendInfoAnalytics", {
                method: "POST",
                body: formData
            });

            if (!response.ok) {
                const text = await response.text();
                console.warn("Falha no envio: ", response.status, text);
                setErrorMessage("Erro do servidor ao enviar dados. Tente novamente mais tarde.");
                setLoading(false);
                return;
            }

            const data = await response.json();
            localStorage.setItem('chatId', data.uuid || "");

            const resolvedMatch = data.match ?? data.responseGemini?.match_score ?? "--";
            const resolvedResumo = data.resumo ?? data.responseGemini?.resumo ?? "Não foi possível gerar o resumo.";
            setMatch(resolvedMatch);
            setResultado(resolvedResumo);
            setShowDashboard(true);
            setAnaliseExistente(true);

        } catch (error) {
            console.error(error);
            setErrorMessage("Erro de conexão: não foi possível chegar ao servidor. Tente novamente mais tarde.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className={`${isDarkMode ? 'dark-mode' : 'light-mode'} `}>
            {isDarkMode ? <Starfield /> : <BlackStarfield />}
            <div className="app-container">
                {loading && (
                    <div
                        className="loading-overlay"
                        style={{
                            backgroundImage: `url(${LoadingImg})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                        }}
                    >
                        <div className="loading-wave" aria-hidden="true" />
                        <div className="loading-card">
                            <div className="loading-spinner" aria-label="Carregando">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                            <p>{loadingMessages[loadingStage]}</p>
                        </div>
                    </div>
                )}
                <header className="header">
                    <img className="logo" src={isDarkMode ? ImgLight : ImgDark} alt="LogiQ Sync Logo" />
                    <button id="theme-toggle" onClick={toggleTheme}>
                        {isDarkMode ? 'Modo Claro' : 'Modo Escuro'}
                    </button>
                </header>

                <main className="main-content">

                    {/* Renderização Condicional: Se showDashboard for FALSE, mostra os inputs */}
                    {!showDashboard ? (
                        <section className="input-section centered-view">
                            <h3>Entrada de Dados</h3>

                            <div className="field-group">
                                <label>Seu Currículo</label>
                                <div className="file-input-wrapper">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".pdf, .doc, .docx"
                                        className="file-input"
                                        onChange={handleFileChange}
                                    />

                                    <div
                                        className={`custom-file-button ${hasFile ? 'has-file' : ''}`}
                                        onClick={handleFileButtonClick}
                                    >
                                        <div className="button-content">
                                            {hasFile ? (
                                                /* Ícone de Verificado (Check) */
                                                <svg className="upload-icon success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                                    <polyline points="20 6 9 17 4 12"></polyline>
                                                </svg>
                                            ) : (
                                                /* Ícone de Upload Original */
                                                <svg className="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                    <polyline points="17 8 12 3 7 8"></polyline>
                                                    <line x1="12" y1="3" x2="12" y2="15"></line>
                                                </svg>
                                            )}
                                            <span className="button-text">
                                                {hasFile ? 'Currículo Pronto!' : 'Escolher Arquivo'}
                                            </span>
                                        </div>
                                        <span className={`file-name ${hasFile ? 'active' : ''}`}>
                                            {fileName}
                                        </span>
                                    </div>

                                    {hasFile && (
                                        <button
                                            type="button"
                                            className="clear-file-button"
                                            onClick={handleRemoveFile}
                                        >
                                            Remover arquivo
                                        </button>
                                    )}
                                </div>
                                <h6>Insira apenas Arquivos .pdf e .docx</h6>
                            </div>

                            <div className="field-group">
                                <label>Descrição da Vaga</label>
                                <textarea
                                    placeholder="Cole os requisitos da vaga..."
                                    rows="8"
                                    onChange={(e) => setVaga(e.target.value)}
                                />
                            </div>

                            {errorMessage && (
                                <div className="error-message">{errorMessage}</div>
                            )}

                            <button className="btn-analyze" onClick={enviarDados}>
                                Iniciar Sincronização
                            </button>
                        </section>
                    ) : (

                        /* Se showDashboard for TRUE, mostra o Dashboard e o Chat */
                        <section className="display-section centered-view">
                            <button className="btn-clear" onClick={ResetarChat}>
                                Limpar análise
                            </button>
                            <h4>DashBoard</h4>
                            <div className="dashboard-summary">
                                <div className="mini-card">
                                    <span className="label">Match:</span>
                                    <span className="value match">{match}</span>
                                </div>
                                <div className="mini-feedback">
                                    <p>{resultado ? resultado : "Nenhuma análise realizada ainda."}</p>
                                </div>
                            </div>

                            <div className="chat-container primary-focus">
                                <div className="chat-header">
                                    <h4>Mentor LogiQ (IA)</h4>
                                    <span className="status-online">Online</span>
                                </div>
                                <div className="chat-messages">
                                    {messages.map((msg, index) => (
                                        <div
                                            key={index}
                                            className={msg.role === "user" ? "msg-user" : "msg-ai"}
                                        >
                                            <strong>
                                                {msg.role === "user" ? "Você:" : "LogiQ Mentor:"}
                                            </strong>{" "}
                                            {msg.content}
                                        </div>
                                    ))}
                                </div>
                                <div className="chat-input-area">
                                    <input
                                        type="text"
                                        className="chat-input"
                                        placeholder="Digite sua dúvida técnica ou peça dicas para a vaga..."
                                    />
                                    <button className="btn-send" onClick={() => sendPrompt()}>Enviar</button>
                                </div>
                            </div>
                        </section>
                    )}
                </main>
            </div>
        </div>
    )
}