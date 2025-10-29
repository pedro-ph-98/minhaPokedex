document.addEventListener('DOMContentLoaded', () => {
  const pokedexContainer = document.getElementById('pokedex');
  const btnAnterior = document.querySelector('.btn-anterior');
  const btnProximo = document.querySelector('.btn-proximo');
  const message = document.getElementById('message');
  const searchInput = document.getElementById('searchInput');
  const searchButton = document.getElementById('searchButton');
  const clearSearchButton = document.getElementById('clearSearchButton');
  const favoritesButton = document.getElementById('favoritesButton');

  let offset = 0;
  const limit = 20;
  let showingFavorites = false;

  let favoritos = JSON.parse(localStorage.getItem('favoritos')) || [];

  // --- Carrega lista principal de Pokémon ---
  async function carregarPokemons() {
    pokedexContainer.innerHTML = '';
    message.textContent = 'Carregando...';

    try {
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=${offset}`);
      const data = await response.json();

      // Busca todos os detalhes em paralelo
      const promises = data.results.map(p => fetch(p.url).then(r => r.json()));
      const pokemons = await Promise.all(promises);

      // Ordena por ID antes de exibir
      pokemons.sort((a, b) => a.id - b.id);

      message.textContent = '';
      pokemons.forEach(pokemon => criarCardPokemon(pokemon));
    } catch (error) {
      console.error(error);
      message.textContent = 'Erro ao carregar os Pokémon.';
    }
  }

  // --- Cria o card 
  function criarCardPokemon(pokemon) {
    const card = document.createElement('div');
    card.classList.add('pokemon-card');
    card.innerHTML = `
      <img src="${pokemon.sprites.front_default}" alt="${pokemon.name}">
      <h3>${pokemon.name}</h3>
      <p>#${pokemon.id}</p>
    `;

    card.addEventListener('click', () => mostrarDetalhes(pokemon));
    pokedexContainer.appendChild(card);
  }

  // Adiciona ou remove dos favoritos
  function toggleFavorito(id) {
    if (favoritos.includes(id)) {
      favoritos = favoritos.filter(fav => fav !== id);
    } else {
      favoritos.push(id);
    }
    localStorage.setItem('favoritos', JSON.stringify(favoritos));
  }

  //Mostra apenas favoritos 
  async function mostrarFavoritos() {
    pokedexContainer.innerHTML = '';
    message.textContent = 'Carregando favoritos...';
    showingFavorites = true;

    if (favoritos.length === 0) {
      message.textContent = 'Nenhum Pokémon favoritado ainda.';
      return;
    }

    try {
      const promises = favoritos.map(id =>
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json())
      );
      const pokemons = await Promise.all(promises);

      // Ordena favoritos por ID
      pokemons.sort((a, b) => a.id - b.id);

      message.textContent = '';
      pokemons.forEach(pokemon => criarCardPokemon(pokemon));
    } catch (error) {
      message.textContent = 'Erro ao carregar favoritos.';
    }
  }

  // Mostra detalhes no modal
function mostrarDetalhes(pokemon) {
  const tipos = pokemon.types.map(t => t.type.name).join(', ');
  const altura = pokemon.height / 10;
  const peso = pokemon.weight / 10;
  const isFavorito = favoritos.includes(pokemon.id);

  // Tenta pegar o GIF; se não existir, usa a imagem oficial
  const gif =
    pokemon.sprites.versions?.["generation-v"]?.["black-white"]?.animated?.front_default ||
    pokemon.sprites.other["official-artwork"].front_default ||
    pokemon.sprites.front_default;

  const modal = document.createElement('div');
  modal.classList.add('modal');
  modal.innerHTML = `
    <div class="modal-content">
      <span class="close">&times;</span>
      <img src="${gif}" alt="${pokemon.name}">
      <h2>${pokemon.name} (#${pokemon.id})</h2>
      <p><strong>Tipo:</strong> ${tipos}</p>
      <p><strong>Altura:</strong> ${altura.toFixed(1)} m</p>
      <p><strong>Peso:</strong> ${peso.toFixed(1)} kg</p>
      <button id="favButton" class="fav-btn">
        ${isFavorito ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = modal.querySelector('.close');
  const favBtn = modal.querySelector('#favButton');

  closeBtn.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  favBtn.addEventListener('click', () => {
    toggleFavorito(pokemon.id);
    favBtn.textContent = favoritos.includes(pokemon.id)
      ? 'Remover dos Favoritos'
      : 'Adicionar aos Favoritos';
  });
}

  // Botões de navegação
  btnProximo.addEventListener('click', () => {
    if (showingFavorites) return;
    offset += limit;
    carregarPokemons();
  });

  btnAnterior.addEventListener('click', () => {
    if (showingFavorites) return;
    if (offset >= limit) {
      offset -= limit;
      carregarPokemons();
    }
  });

  // Busca por nome
  searchButton.addEventListener('click', async () => {
    const query = searchInput.value.toLowerCase().trim();
    if (!query) return;

    pokedexContainer.innerHTML = '';
    message.textContent = 'Buscando...';

    try {
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${query}`);
      if (!response.ok) throw new Error('Pokémon não encontrado');
      const pokemon = await response.json();

      message.textContent = '';
      criarCardPokemon(pokemon);
    } catch (error) {
      message.textContent = 'Nenhum resultado encontrado.';
    }
  });

  //  Botão limpar busca
  clearSearchButton.addEventListener('click', () => {
    searchInput.value = '';
    offset = 0;
    showingFavorites = false;
    favoritesButton.textContent = 'Mostrar Favoritos';
    carregarPokemons();
  });

  //  Botão de favoritos
  favoritesButton.addEventListener('click', () => {
    showingFavorites = !showingFavorites;
    favoritesButton.textContent = showingFavorites ? 'Voltar' : 'Mostrar Favoritos';
    showingFavorites ? mostrarFavoritos() : carregarPokemons();
  });

  // Inicialização
  carregarPokemons();
});
