//gets the form element by its ID
const form = document.getElementById("pet-form");

//gets the div where pet results show up
const resultsDiv = document.getElementById("results");

//listens for the form submission event
form.addEventListener("submit", onFormSubmit);

//function that handles form submission
function onFormSubmit(event) {
  event.preventDefault(); //prevents default form submission (page reload)

  //collects all input values from the form
  const formData = new FormData(form);

  //then converts the form data to a simple JavaScript object
  const searchData = Object.fromEntries(formData.entries());

  //logs the form data for debugging
  console.log("Form Data:", searchData);

  //calls the function to fetch adoptable pets based on type, zip & color
  getAdoptablePets(searchData.pets, searchData.zipcode, searchData.color);

  //optional reset the form after submission (commented out)
  // form.reset();
}

//function to get an OAuth token from Petfinder
function getToken() {
  return fetch("https://api.petfinder.com/v2/oauth2/token", {
    method: "POST", //used POST method to request token
    headers: { "Content-Type": "application/x-www-form-urlencoded" }, //required header
    body: new URLSearchParams({
      grant_type: "client_credentials", //gives type for token request
      client_id: "AyQX42wVOPbhIZw1SSN5Fqn5gOM1FzrbBYAjVpcs29lq8g2Tsz", //my client ID
      client_secret: "u8TYfWz7DCotxzK5hZuLxkBp4joq1s17Szn9T0oT" //my client secret
    })
  })
    .then((res) => res.json()) //changes response to JSON
    .then((data) => data.access_token) //removes and returns only the access token
    .catch((error) => console.error("Error fetching token:", error)); //logs any errors
}

//function that fetches adoptable pets based on type, zip & color
function getAdoptablePets(type, userLocation, colorFilter = "") {
  //shows loading message while fetching data
  resultsDiv.innerHTML = "<p>Loading pets...</p>";

  //figures out which pet types to fetch
  const types =
    type === "" || type === "all" ? ["dog", "cat", "bird", "rabbit"] : [type];

  const LIMIT = 20; //keeps pet number same as before

  //gets the OAuth token first
  getToken().then((token) => {
    //creates a fetch request for each pet type
    const fetches = types.map((t) => {
      //adds color filter if provided
      const colorParam = colorFilter ? `&color=${colorFilter}` : "";

      //builds the API URL for this pet type and location
      const url = `https://api.petfinder.com/v2/animals?type=${t}&location=${userLocation}&limit=${LIMIT}${colorParam}`;

      //fetches data from Petfinder API
      return fetch(url, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => res.json()) //changes response to JSON
        .then((data) => {
          console.log(`Data for ${t}:`, data); //logs full API response per type
          return data.animals || []; //returns array of animals or empty array
        })
        .catch((error) => {
          console.error(`Error fetching ${t}:`, error); //logs errors for each type
          return []; //returns an empty array if fetch fails
        });
    });

    //waits for all fetch requests to finish
    Promise.all(fetches).then((results) => {
      const allPets = results.flat(); //combines all pet arrays into one
      console.log("All pets combined:", allPets); //logs all pets fetched
      displayPets(allPets); //shows all pets on the page
    });
  });
}

//function to decode HTML entities in pet descriptions
function decodeHTML(html) {
  const txt = document.createElement("textarea"); //makes a temporary textarea element
  txt.innerHTML = html; //sets innerHTML to the encoded string
  return txt.value; //returns the decoded string
}

//function to display pets on the page
function displayPets(pets) {
  resultsDiv.innerHTML = ""; //clears any previous results

  //if no pets are found then show a message
  if (!pets || pets.length === 0) {
    resultsDiv.innerHTML = "<p>No pets found for your search. Try again!</p>";
    return;
  }

  //loops through each pet and creates a card
  for (let pet of pets) {
    //removes pet info or provide fallback values
    const name = pet.name || "Pet not found";
    const breed = pet.breeds?.primary || "Breed unknown";
    const color = pet.colors?.primary || "Color unknown";
    const description = pet.description
      ? decodeHTML(pet.description)
      : "No description available";

    //uses the first available photo or a placeholder image
    const imageHTML =
      pet.photos?.length > 0
        ? `<img src="${pet.photos[0].medium}" alt="${name}">`
        : `<img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS5KPHD8rF4hDCmj8ZWX2gV-M4D1kobkYQupkrJHVY_1P9IaJRpwgkhNe0&s" alt="No image available">`;

    //creates a div element for the pet card
    const petCard = document.createElement("div");
    petCard.classList.add("pet-card");

    //inserts pet information into the card
    petCard.innerHTML = `
      ${imageHTML}
      <h3>${name}</h3>
      <p>Breed ${breed}</p>
      <p>Color ${color}</p>
      <p>${description}</p>
    `;

    //adds the pet card to the results container
    resultsDiv.appendChild(petCard);
  }
}
