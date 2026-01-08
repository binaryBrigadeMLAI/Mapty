'use strict';

// prettier-ignore

const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');

class Workout{
    date = new Date();
    id = (Date.now() + '').slice(-10);
    clicks = 0;

    constructor(coords, distance, duration){
        this.coords = coords;
        this.distance = distance;
        this.duration = duration;
    }

    _setDescripition(){
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        this.description = `${this.type[0].toUpperCase()}${this.type.slice(1)} on ${months[this.date.getMonth()]} ${this.date.getDate()}`
    }

    _clicks(){
        this.clicks++;
    }
}

class Running extends Workout{
    constructor(coords, distance, duration, cadence){
        super(coords, distance, duration); 
        this.cadence = cadence;
        this.type = 'running'
        this.calcPace()
        this._setDescripition()
    }

    calcPace(){
        this.pace = this.duration / this.distance;
        return this.pace;
    }
}

class Cycling extends Workout{
    constructor(coords, distance, duration, elevationGain){
        super(coords, distance, duration);
        this.elevationGain = elevationGain;
        this.type = 'cycling'
        this.calcSpeed()
        this._setDescripition()
    }
    calcSpeed(){
        this.speed = this.distance / (this.duration / 60);
        return this.speed;
    }
}

// const run1 = new Running([42.45930713353041, -83.46982955932619], 5.2, 24, 178)
// const cycling1 = new Cycling([45, -85], 27, 95, 523)
// console.log(run1, cycling1)

class App{
    #mapZoomLevel = 13
    #map;
    #mapEvent;
    #workouts = [];
    
    constructor(){
        form.addEventListener('submit', this._newWorkout.bind(this))

        this._getLocalStorage()
        
        inputType.addEventListener('change', this._toggleElevationField)

        this._getPosition()
        containerWorkouts.addEventListener('click', this._moveToPopup.bind(this))
    }

    _getPosition(){
        if (navigator.geolocation)
        navigator.geolocation.getCurrentPosition(this._loadMap.bind(this), function(err){
            console.log(err)
        })
    }

    _loadMap(position){
            const coords = [position.coords.latitude, position.coords.longitude]
            this.#map = L.map('map').setView(coords, this.#mapZoomLevel);
        
            L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(this.#map);
            
        
            this.#map.on('click', this._showForm.bind(this))

            this.#workouts.forEach(work => {
                this._renderWorkout(work)
                this._renderWorkoutMarker(work)
            })
    }

    _showForm(mapE){
        form.classList.remove('hidden');
        inputDistance.focus()
        this.#mapEvent = mapE;
    }

    _hideForm(){
        inputDistance.value = inputDuration.value = inputCadence.value = inputElevation.value = '';
        form.style.display = 'none';
        form.classList.add('hidden');
        setTimeout(() => {
            form.style.display = 'grid';
        }, 1000)
    }

    _toggleElevationField(){
        const type = inputType.value;
        const validInputs = (...inputs) => inputs.every(inp => Number.isFinite(inp));
        const allPositive = (...inputs) => inputs.every(inp => inp > 0)
        let cadence = +inputCadence.value;
        let elevation = +inputElevation.value;
        if(type === "cycling"){
            if(validInputs(cadence) && allPositive(cadence)){
                inputElevation.value = inputCadence.value;
            }
        }

        if(type === "running"){
            if(validInputs(elevation) && allPositive(elevation)){
                inputCadence.value = inputElevation.value;
            }
        }
        inputElevation.closest('.form__row').classList.toggle('form__row--hidden')
        inputCadence.closest('.form__row').classList.toggle('form__row--hidden')
    }

    _newWorkout(e){
        const validInputs = (...inputs) => inputs.every(inp => Number.isFinite(inp));
        const allPositive = (...inputs) => inputs.every(inp => inp > 0)

        e.preventDefault()
        const type = inputType.value;
        const distance = +inputDistance.value;
        const duration = +inputDuration.value;
        let workout;
        const lat = this.#mapEvent.latlng.lat;
        const lng = this.#mapEvent.latlng.lng;

        if(type === 'running'){
            const cadence = +inputCadence.value;
            if(!validInputs(distance, cadence, duration) || !allPositive(distance, duration, cadence)){
                return alert("Inputs have to be positive numbers!");
            }
            workout = new Running([lat, lng], distance, duration, cadence)
        }

        if(type === 'cycling'){
            const elevation = +inputElevation.value;
            if(!validInputs(distance, elevation, duration) || !allPositive(distance, duration)){
                return alert("Inputs have to be positive numbers!");
            }
            workout = new Cycling([lat, lng], distance, duration, elevation)
        }

        this.#workouts.push(workout);

        this._renderWorkoutMarker(workout)
        this._renderWorkout(workout)
        this._hideForm()
        this._setLocalStorage()
    }

    _renderWorkoutMarker(workout){
        L.marker(workout.coords).addTo(this.#map)
        .bindPopup(L.popup({
            maxWidth: 250,
            minWidth: 100,
            autoClose: false,
            closeOnClick: false,
            className: `${workout.type}-popup`
        }))
        .setPopupContent(`${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'} ${workout.description}`)
        .openPopup();
    }


    _renderWorkout(workout){
        let html = `
        <li class="workout workout--${workout.type}" data-id="${workout.id}">
          <h2 class="workout__title">${workout.description}</h2>
          <div class="workout__details">
            <span class="workout__icon">${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'}</span>
            <span class="workout__value">${workout.distance}</span>
            <span class="workout__unit">km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⏱</span>
            <span class="workout__value">${workout.duration}</span>
            <span class="workout__unit">min</span>
          </div>`;
        
        if(workout.type === 'running'){
            html += `
            <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.pace.toFixed(1)}</span>
            <span class="workout__unit">min/km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">🦶🏼</span>
            <span class="workout__value">${workout.cadence}</span>
            <span class="workout__unit">spm</span>
          </div>
        </li>`
        }

        if(workout.type === 'cycling'){
            html += `
          <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.speed.toFixed()}</span>
            <span class="workout__unit">km/h</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⛰</span>
            <span class="workout__value">${workout.elevationGain}</span>
            <span class="workout__unit">m</span>
          </div>
        </li>`
        }
        form.insertAdjacentHTML('afterend', html)
    }

    _moveToPopup(e){
        const workoutEl = e.target.closest('.workout');
        if(!workoutEl) return;
        const workout = this.#workouts.find(work => work.id === workoutEl.dataset.id)
        this.#map.setView(workout.coords, this.#mapZoomLevel, {
            animate: true,
            pan: {
                duration: 1,
            }
        })
        workout._clicks()
        console.log(workout.clicks)
    }

    _setLocalStorage(){
        localStorage.setItem('workouts', JSON.stringify(this.#workouts))
    }

    _getLocalStorage(){
        const data = JSON.parse(localStorage.getItem('workouts'));
        if(!data) return;
        const dataObjectsRelatedProtos = data.map(workout => this._localStorageDataGetPlacement(workout))
        this.#workouts = dataObjectsRelatedProtos;
    }

    reset(){
        localStorage.removeItem('workouts');
        location.reload()
    }

    _localStorageDataGetPlacement(workout){
        if(workout.type === 'running'){
            return new Running(workout.coords, workout.distance, workout.duration, workout.cadence)
        }

        if(workout.type === 'cycling'){
            return new Cycling(workout.coords, workout.distance, workout.duration, workout.elevationGain)
        }
    }
}


const app = new App();
