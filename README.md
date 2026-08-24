# 📦 Calculadora de Paletização 3D Interativa

![Version](https://img.shields.io/badge/version-2.0-38bdf8)
![Three.js](https://img.shields.io/badge/Three.js-r128-black)
![License](https://img.shields.io/badge/license-MIT-green)

Uma aplicação web moderna, interativa e visual em 3D para otimização, cálculo e simulação logistica de arranjo de caixas em paletes. Desenvolvida com **Three.js**, **WebGL** e **JavaScript Vanilla**.

---

## 🌐 Link da Aplicação Online
> 🔗 **[Acessar a Calculadora de Paletização 3D](LINK_DO_SITE_AQUI)** *(Link será adicionado em breve)*

---

## ✨ Principais Funcionalidades

### 📐 1. Motor de Cálculo e Otimização 3D
* **Arranjo Automático Perfeito**: Calcula o melhor aproveitamento de área e orientação das caixas (Comprimento vs. Largura).
* **Multi-Paletes Automático**: Divide o volume total de caixas na quantidade necessária de paletes.
* **Unidades Configuráveis**: Alterne dinamicamente entre `cm`, `mm` e `m`.

### 🔄 2. Controle e Estabilidade de Camadas (Amarração)
* **Amarração Automática**: Rotação alternada de 180° em camadas pares para garantir estabilidade estrutural da pilha.
* **Rotação Manual de Camada (90° e 180°)**: Botões dedicados para girar o padrão de qualquer camada individualmente em 90° ou 180°.
* **Duplicação de Camada**: Botão **"📋 Duplicar esta Camada"** para clonar arranjos personalizados para o topo da pilha.

### ⚖️ 3. Análise de Carga e Segurança
* **Peso Total e Carga Máxima**: Verificação em tempo real do peso estimado da pilha em comparação com a capacidade máxima do palete (`kg`).
* **Alerta de Segurança**: Indicador visual (Seguro vs. Limite Excedido).

### 🎨 4. Modos de Visualização 3D
* **Modo Normal**: Textura realista de papelão e madeira.
* **Modo Técnico**: Wireframe de alta precisão com linhas limpas.
* **Modo Camadas**: Cores distintas para cada nível da pilha.
* **Modo Raio-X**: Transparência para inspeção interna de caixas.

### 🖐️ 5. Edição Manual Interativa
* Seleção de caixas com mouse/touch.
* Adicionar, remover e mover caixas individualmente no espaço 3D.
* Atalhos rápidos de teclado (`G` para girar caixa, `Del` para remover, `A` para adicionar).

### 🎬 6. Animação de Montagem e Exportação
* Simulação passo a passo da montagem do palete com controle de velocidade.
* Exportação de relatórios em **PDF**, screenshot em **PNG** de alta qualidade e backup de dados em **JSON**.

---

## 🚀 Como Executar Localmente

### Pré-requisitos
Nenhuma dependência complexa é necessária! Basta um navegador moderno com suporte a WebGL e um servidor HTTP simples.

### Passo a Passo:

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/JulioAndrade07-art/Calculadora-de-pallets.git
   cd Calculadora-de-pallets
   ```

2. **Inicie um servidor HTTP local:**
   * Usando Python:
     ```bash
     python -m http.server 8080
     ```
   * Ou usando Node.js / npx:
     ```bash
     npx serve .
     ```

3. **Acesse no navegador:**
   Abra [http://localhost:8080](http://localhost:8080) em seu navegador.

---

## 🛠️ Tecnologias Utilizadas

* **HTML5 & CSS3**: Interface responsiva com design Glassmorphism e Dark Mode.
* **JavaScript ES6+**: Arquitetura modular limpa (`app.js`, `palletization.js`, `scene3d.js`, `ui.js`, `interaction.js`, `storage.js`).
* **Three.js**: Renderização 3D WebGL de alto desempenho com iluminação suave e sombras.

---

## 📄 Licença

Este projeto está sob a licença MIT. Sinta-se livre para utilizar, modificar e contribuir!
