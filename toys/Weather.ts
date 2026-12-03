export default interface WeatherInfo {
    name: string;
    main: {
        humidity: number;
        temp: number;
        temp_max: number;
        temp_min: number;
    },
    weather: {
        description: string;
    }[];
    wind: {
        speed: number;
    };
}