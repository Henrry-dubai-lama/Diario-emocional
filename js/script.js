
const localAdapter = (() => {
    const USERS_KEY = "diarioEmocional.usuarios.v1";
    const SESSION_KEY = "diarioEmocional.sessao.v1";
    const PASSWORD_ITERATIONS = 120000;

    function readUsers() {
        const savedUsers = localStorage.getItem(USERS_KEY);

        if (!savedUsers) {
            return [];
        }

        const users = JSON.parse(savedUsers);

        if (!Array.isArray(users)) {
            throw new Error("Os dados de contas salvos estão inválidos.");
        }

        return users;
    }

    function writeUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function toBase64(bytes) {
        return btoa(String.fromCharCode(...new Uint8Array(bytes)));
    }

    function fromBase64(value) {
        return Uint8Array.from(atob(value), character => character.charCodeAt(0));
    }

    async function hashPassword(password, salt) {
        if (!window.crypto || !window.crypto.subtle) {
            throw new Error("A segurança do navegador não está disponível. Abra o projeto em localhost ou HTTPS.");
        }

        const key = await window.crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode(password),
            "PBKDF2",
            false,
            ["deriveBits"]
        );
        const hash = await window.crypto.subtle.deriveBits(
            {
                name: "PBKDF2",
                salt,
                iterations: PASSWORD_ITERATIONS,
                hash: "SHA-256"
            },
            key,
            256
        );

        return toBase64(hash);
    }

    function createId() {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    }

    function publicUser(user) {
        return {
            id: user.id,
            nome: user.nome,
            email: user.email
        };
    }

    function setSession(userId) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
    }

    return {
        async register({ nome, email, senha }) {
            const users = readUsers();
            const emailNormalizado = email.trim().toLowerCase();

            if (users.some(user => user.email === emailNormalizado)) {
                throw new Error("Já existe uma conta cadastrada com esse email.");
            }

            const salt = window.crypto.getRandomValues(new Uint8Array(16));
            const user = {
                id: createId(),
                nome: nome.trim(),
                email: emailNormalizado,
                passwordSalt: toBase64(salt),
                passwordHash: await hashPassword(senha, salt)
            };

            users.push(user);
            writeUsers(users);
            setSession(user.id);

            return publicUser(user);
        },

        async login({ email, senha }) {
            const emailNormalizado = email.trim().toLowerCase();
            const user = readUsers().find(account => account.email === emailNormalizado);

            if (!user) {
                throw new Error("Email ou senha incorretos.");
            }

            const salt = fromBase64(user.passwordSalt);
            const passwordHash = await hashPassword(senha, salt);

            if (passwordHash !== user.passwordHash) {
                throw new Error("Email ou senha incorretos.");
            }

            setSession(user.id);
            return publicUser(user);
        },

        async getCurrentUser() {
            const savedSession = localStorage.getItem(SESSION_KEY);

            if (!savedSession) {
                return null;
            }

            const session = JSON.parse(savedSession);
            const user = readUsers().find(account => account.id === session.userId);

            if (!user) {
                localStorage.removeItem(SESSION_KEY);
                return null;
            }

            return publicUser(user);
        },

        async getProfilePhoto(userId) {
            return localStorage.getItem(`diarioEmocional.foto.${userId}`);
        },

        async saveProfilePhoto(userId, photo) {
            localStorage.setItem(`diarioEmocional.foto.${userId}`, photo);
        },

        async logout() {
            localStorage.removeItem(SESSION_KEY);
        }
    };
})();

window.DiarioEmocional = {
    auth: {
        register: data => localAdapter.register(data),
        login: data => localAdapter.login(data),
        getCurrentUser: () => localAdapter.getCurrentUser(),
        logout: () => localAdapter.logout()
    },
    profile: {
        getPhoto: userId => localAdapter.getProfilePhoto(userId),
        savePhoto: (userId, photo) => localAdapter.saveProfilePhoto(userId, photo)
    }
};

const cadastroForm = document.getElementById("cadastroForm");
if (cadastroForm) {
    cadastroForm.addEventListener("submit", async event => {
        event.preventDefault();

        const senha = document.getElementById("senha").value;
        const confirmarSenha = document.getElementById("Confirmarsenha").value;

        if (senha !== confirmarSenha) {
            alert("As senhas não conferem.");
            return;
        }

        try {
            await window.DiarioEmocional.auth.register({
                nome: document.getElementById("nome").value,
                email: document.getElementById("email").value,
                senha
            });
            window.location.href = "diario.html";
        } catch (erro) {
            console.error("Não foi possível criar a conta.", erro);
            alert(erro.message || "Não foi possível criar a conta.");
        }
    });
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        try {
            await window.DiarioEmocional.auth.login({
                email: document.getElementById("email").value,
                senha: document.getElementById("senha").value
            });
            window.location.href = "diario.html";
        } catch (erro) {
            console.error("Não foi possível entrar na conta.", erro);
            alert(erro.message || "Não foi possível entrar na conta.");
        }
    });
}