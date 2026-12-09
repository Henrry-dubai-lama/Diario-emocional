
const fotoInput = document.getElementById("fotoInput");
const fotoPreview = document.getElementById("fotoPreview");
const fotoPlaceholder = document.getElementById("fotoPlaceholder");
const nomeUsuario = document.getElementById("nomeUsuario");
const emailUsuario = document.getElementById("emailUsuario");
const sairBtn = document.getElementById("SairBtn");

async function carregarPerfil() {
    const usuario = await window.DiarioEmocional.auth.getCurrentUser();

    if (!usuario) {
        window.location.href = "login.html";
        return null;
    }

    nomeUsuario.textContent = usuario.nome;
    emailUsuario.textContent = usuario.email;

    const fotoSalva = await window.DiarioEmocional.profile.getPhoto(usuario.id);
    if (fotoSalva && fotoPreview && fotoPlaceholder) {
        fotoPreview.src = fotoSalva;
        fotoPreview.style.display = "block";
        fotoPlaceholder.style.display = "none";
    }

    return usuario;
}

let usuarioAtual;
carregarPerfil()
    .then(usuario => {
        usuarioAtual = usuario;
    })
    .catch(erro => {
        console.error("Não foi possível carregar o perfil.", erro);
        alert("Não foi possível carregar os dados do perfil.");
    });

if (sairBtn) {
    sairBtn.addEventListener("click", async function () {
        try {
            await window.DiarioEmocional.auth.logout();
            window.location.href = "login.html";
        } catch (erro) {
            console.error("Não foi possível encerrar a sessão.", erro);
            alert("Não foi possível sair da conta.");
        }
    });
}

if (fotoInput && fotoPreview && fotoPlaceholder) {
    fotoInput.addEventListener("change", function () {
        const arquivo = this.files[0];

        if (!arquivo) return;

        if (!arquivo.type.startsWith("image/")) {
            alert("Escolha um arquivo de imagem.");
            this.value = "";
            return;
        }

        if (arquivo.size > 1024 * 1024) {
            alert("A imagem deve ter no máximo 1 MB.");
            this.value = "";
            return;
        }

        const leitor = new FileReader();

        leitor.onload = async function () {
            const imagem = leitor.result;
            fotoPreview.src = imagem;
            fotoPreview.style.display = "block";
            fotoPlaceholder.style.display = "none";

            try {
                if (!usuarioAtual) {
                    usuarioAtual = await window.DiarioEmocional.auth.getCurrentUser();
                }

                if (!usuarioAtual) {
                    throw new Error("Entre na sua conta antes de salvar uma foto.");
                }

                await window.DiarioEmocional.profile.savePhoto(usuarioAtual.id, imagem);
            } catch (erro) {
                console.error("Não foi possível salvar a foto do perfil.", erro);
                alert(erro.message || "A foto apareceu, mas não foi possível salvá-la.");
            }
        };

        leitor.readAsDataURL(arquivo);
    });
}
