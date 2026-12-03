import type { Station } from '../types';

/**
 * Demo station directory (major Indian railway stations).
 * Coordinates are approximate and only used for map links.
 */
export const STATIONS: Station[] = [
  { code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', zone: 'NR', lat: 28.6431, lng: 77.2197 },
  { code: 'DLI', name: 'Delhi Junction', city: 'Delhi', state: 'Delhi', zone: 'NR', lat: 28.6619, lng: 77.2273 },
  { code: 'NZM', name: 'Hazrat Nizamuddin', city: 'New Delhi', state: 'Delhi', zone: 'NR', lat: 28.5885, lng: 77.2517 },
  { code: 'GZB', name: 'Ghaziabad', city: 'Ghaziabad', state: 'Uttar Pradesh', zone: 'NR', lat: 28.6538, lng: 77.4379 },
  { code: 'AGC', name: 'Agra Cantt', city: 'Agra', state: 'Uttar Pradesh', zone: 'NCR', lat: 27.1577, lng: 77.9995 },
  { code: 'MTJ', name: 'Mathura Junction', city: 'Mathura', state: 'Uttar Pradesh', zone: 'NCR', lat: 27.4924, lng: 77.6737 },
  { code: 'GWL', name: 'Gwalior Junction', city: 'Gwalior', state: 'Madhya Pradesh', zone: 'NCR', lat: 26.2158, lng: 78.1786 },
  { code: 'JHS', name: 'Jhansi Junction', city: 'Jhansi', state: 'Uttar Pradesh', zone: 'NCR', lat: 25.4484, lng: 78.5685 },
  { code: 'BPL', name: 'Bhopal Junction', city: 'Bhopal', state: 'Madhya Pradesh', zone: 'WCR', lat: 23.2685, lng: 77.4020 },
  { code: 'RKMP', name: 'Rani Kamlapati', city: 'Bhopal', state: 'Madhya Pradesh', zone: 'WCR', lat: 23.2294, lng: 77.4340 },
  { code: 'ET', name: 'Itarsi Junction', city: 'Itarsi', state: 'Madhya Pradesh', zone: 'WCR', lat: 22.6145, lng: 77.7625 },
  { code: 'NGP', name: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra', zone: 'CR', lat: 21.1535, lng: 79.0882 },
  { code: 'BSL', name: 'Bhusaval Junction', city: 'Bhusaval', state: 'Maharashtra', zone: 'CR', lat: 21.0450, lng: 75.7860 },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zone: 'WR', lat: 18.9690, lng: 72.8194 },
  { code: 'CSMT', name: 'Mumbai CSMT', city: 'Mumbai', state: 'Maharashtra', zone: 'CR', lat: 18.9400, lng: 72.8353 },
  { code: 'LTT', name: 'Lokmanya Tilak Terminus', city: 'Mumbai', state: 'Maharashtra', zone: 'CR', lat: 19.0700, lng: 72.8890 },
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra', zone: 'CR', lat: 18.5285, lng: 73.8743 },
  { code: 'SUR', name: 'Solapur', city: 'Solapur', state: 'Maharashtra', zone: 'CR', lat: 17.6599, lng: 75.9064 },
  { code: 'ST', name: 'Surat', city: 'Surat', state: 'Gujarat', zone: 'WR', lat: 21.2049, lng: 72.8411 },
  { code: 'BRC', name: 'Vadodara Junction', city: 'Vadodara', state: 'Gujarat', zone: 'WR', lat: 22.3105, lng: 73.1812 },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', zone: 'WR', lat: 23.0225, lng: 72.5806 },
  { code: 'RTM', name: 'Ratlam Junction', city: 'Ratlam', state: 'Madhya Pradesh', zone: 'WR', lat: 23.3315, lng: 75.0367 },
  { code: 'KOTA', name: 'Kota Junction', city: 'Kota', state: 'Rajasthan', zone: 'WCR', lat: 25.1806, lng: 75.8340 },
  { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', zone: 'NWR', lat: 26.9196, lng: 75.7878 },
  { code: 'AII', name: 'Ajmer Junction', city: 'Ajmer', state: 'Rajasthan', zone: 'NWR', lat: 26.4499, lng: 74.6399 },
  { code: 'JU', name: 'Jodhpur Junction', city: 'Jodhpur', state: 'Rajasthan', zone: 'NWR', lat: 26.2936, lng: 73.0243 },
  { code: 'CDG', name: 'Chandigarh', city: 'Chandigarh', state: 'Chandigarh', zone: 'NR', lat: 30.7046, lng: 76.7966 },
  { code: 'LDH', name: 'Ludhiana Junction', city: 'Ludhiana', state: 'Punjab', zone: 'NR', lat: 30.9120, lng: 75.8520 },
  { code: 'JUC', name: 'Jalandhar City', city: 'Jalandhar', state: 'Punjab', zone: 'NR', lat: 31.3230, lng: 75.5760 },
  { code: 'ASR', name: 'Amritsar Junction', city: 'Amritsar', state: 'Punjab', zone: 'NR', lat: 31.6340, lng: 74.8723 },
  { code: 'FZR', name: 'Firozpur Cantt', city: 'Firozpur', state: 'Punjab', zone: 'NR', lat: 30.9331, lng: 74.6226 },
  { code: 'HW', name: 'Haridwar Junction', city: 'Haridwar', state: 'Uttarakhand', zone: 'NR', lat: 29.9457, lng: 78.1642 },
  { code: 'DDN', name: 'Dehradun', city: 'Dehradun', state: 'Uttarakhand', zone: 'NR', lat: 30.3165, lng: 78.0322 },
  { code: 'BSB', name: 'Varanasi Junction', city: 'Varanasi', state: 'Uttar Pradesh', zone: 'NR', lat: 25.3270, lng: 82.9739 },
  { code: 'PRYJ', name: 'Prayagraj Junction', city: 'Prayagraj', state: 'Uttar Pradesh', zone: 'NCR', lat: 25.4400, lng: 81.8200 },
  { code: 'CNB', name: 'Kanpur Central', city: 'Kanpur', state: 'Uttar Pradesh', zone: 'NCR', lat: 26.4530, lng: 80.3500 },
  { code: 'LKO', name: 'Lucknow Charbagh', city: 'Lucknow', state: 'Uttar Pradesh', zone: 'NR', lat: 26.8312, lng: 80.9194 },
  { code: 'GAYA', name: 'Gaya Junction', city: 'Gaya', state: 'Bihar', zone: 'ECR', lat: 24.7955, lng: 85.0002 },
  { code: 'DDU', name: 'Pt. Deen Dayal Upadhyaya', city: 'Mughalsarai', state: 'Uttar Pradesh', zone: 'ECR', lat: 25.2820, lng: 83.1190 },
  { code: 'PNBE', name: 'Patna Junction', city: 'Patna', state: 'Bihar', zone: 'ECR', lat: 25.6022, lng: 85.1395 },
  { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', zone: 'ER', lat: 22.5839, lng: 88.3425 },
  { code: 'SHM', name: 'Shalimar', city: 'Kolkata', state: 'West Bengal', zone: 'SER', lat: 22.5550, lng: 88.3160 },
  { code: 'KGP', name: 'Kharagpur Junction', city: 'Kharagpur', state: 'West Bengal', zone: 'SER', lat: 22.3460, lng: 87.2320 },
  { code: 'BBS', name: 'Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', zone: 'ECoR', lat: 20.2720, lng: 85.8430 },
  { code: 'VSKP', name: 'Visakhapatnam', city: 'Visakhapatnam', state: 'Andhra Pradesh', zone: 'ECoR', lat: 17.7280, lng: 83.3040 },
  { code: 'BZA', name: 'Vijayawada Junction', city: 'Vijayawada', state: 'Andhra Pradesh', zone: 'SCR', lat: 16.5170, lng: 80.6200 },
  { code: 'MAS', name: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zone: 'SR', lat: 13.0827, lng: 80.2707 },
  { code: 'SBC', name: 'KSR Bengaluru City', city: 'Bengaluru', state: 'Karnataka', zone: 'SWR', lat: 12.9760, lng: 77.5720 },
  { code: 'MYS', name: 'Mysuru Junction', city: 'Mysuru', state: 'Karnataka', zone: 'SWR', lat: 12.3180, lng: 76.6390 },
  { code: 'SC', name: 'Secunderabad Junction', city: 'Hyderabad', state: 'Telangana', zone: 'SCR', lat: 17.4340, lng: 78.5010 },
  { code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', zone: 'SCR', lat: 17.3860, lng: 78.4740 },
  { code: 'TVC', name: 'Thiruvananthapuram Central', city: 'Thiruvananthapuram', state: 'Kerala', zone: 'SR', lat: 8.4870, lng: 76.9520 },
  { code: 'ERS', name: 'Ernakulam Junction', city: 'Kochi', state: 'Kerala', zone: 'SR', lat: 9.9670, lng: 76.2860 },
  { code: 'CBE', name: 'Coimbatore Junction', city: 'Coimbatore', state: 'Tamil Nadu', zone: 'SR', lat: 11.0010, lng: 76.9620 },
  { code: 'MDU', name: 'Madurai Junction', city: 'Madurai', state: 'Tamil Nadu', zone: 'SR', lat: 9.9190, lng: 78.1190 },
  { code: 'MAO', name: 'Madgaon', city: 'Margao', state: 'Goa', zone: 'KR', lat: 15.2740, lng: 73.9600 },
  { code: 'KRMI', name: 'Karmali', city: 'Goa', state: 'Goa', zone: 'KR', lat: 15.5450, lng: 73.9070 },
  { code: 'RN', name: 'Ratnagiri', city: 'Ratnagiri', state: 'Maharashtra', zone: 'KR', lat: 16.9940, lng: 73.3000 },
  { code: 'GNT', name: 'Guntur Junction', city: 'Guntur', state: 'Andhra Pradesh', zone: 'SCR', lat: 16.3070, lng: 80.4420 },
];

export const STATION_BY_CODE: Record<string, Station> = Object.fromEntries(
  STATIONS.map((s) => [s.code, s]),
);

export function stationName(code: string): string {
  return STATION_BY_CODE[code]?.name ?? code;
}
