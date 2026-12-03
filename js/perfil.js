
// ===== FOTO DE PERFIL =====

const fotoInput = document.getElementById("fotoInput");
const fotoPreview = document.getElementById("fotoPreview");
const fotoPlaceholder = document.getElementById("fotoPlaceholder");

// Carregar foto salva anteriormente
const fotoSalva = localStorage.getItem("fotoPerfil");

if (fotoSalva) {
    fotoPreview.src = fotoSalva;
    fotoPreview.style.display = "block";
    fotoPlaceholder.style.display = "none";
}

// Escolher uma nova foto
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

    leitor.onload = function () {
        const imagem = leitor.result;

        // Mostrar a foto escolhida
        fotoPreview.src = imagem;
        fotoPreview.style.display = "block";
        fotoPlaceholder.style.display = "none";

        // Salvar a foto no navegador
        try {
            localStorage.setItem("fotoPerfil", imagem);
        } catch (erro) {
            alert("A foto apareceu, mas não foi possível salvá-la no navegador.");
        }
    };

    leitor.readAsDataURL(arquivo);
});
