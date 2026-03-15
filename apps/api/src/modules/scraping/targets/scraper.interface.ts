export interface ScrapedFlight {
  origin_iata: string;
  destination_iata: string;
  departure_date: string;
  departure_time: string;
  arrival_time: string;
  airline: string;
  stops: number;
  price: number;
  currency: string;
  source: string;
  agency?: string;
  booking_url?: string;
}

export interface ScrapeResult {
  flights: ScrapedFlight[];
  success: boolean;
  error?: string;
  duration_ms: number;
}
