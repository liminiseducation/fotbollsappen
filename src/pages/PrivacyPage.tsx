import { useNavigate } from 'react-router-dom';
import SportIcon from '../components/SportIcon';

export default function PrivacyPage() {
  const navigate = useNavigate();
  return <main className="sport-page sport-notice sport-prose">
    <button className="sport-back" aria-label="Tillbaka" onClick={() => navigate(-1)}><SportIcon name="back"/></button>
    <h1 className="sport-title">Integritetspolicy</h1>
    <p>Gäller från 27 december 2026.</p>
    <h2>Vem ansvarar?</h2>
    <p>Liminis Education Center ansvarar för personuppgifterna i Fotbollsappen. Kontakta oss på <a className="login-link" href="mailto:info@liminis.se">info@liminis.se</a>.</p>
    <h2>Vad sparar vi?</h2>
    <p>Vi frågar inte efter e-post eller telefonnummer.</p>
    <ul>
      <li>Användarnamn och krypterat lösenord, för att du ska kunna logga in.</li>
      <li>Hemstad och att du har intygat att du är minst 18 år.</li>
      <li>Matcher du skapar och matcher du är anmäld till.</li>
      <li>Tekniska loggar, till exempel IP-adress, för drift och säkerhet.</li>
    </ul>
    <p>Vi behöver uppgifterna för att kunna erbjuda tjänsten du skapar konto för. Loggarna behövs för att skydda tjänsten. Vi visar ingen reklam och säljer inga uppgifter.</p>
    <h2>Vem ser uppgifterna?</h2>
    <p>Andra inloggade spelare ser ditt användarnamn, dina matcher och vilka matcher du är anmäld till.</p>
    <p>Supabase sparar uppgifterna i en databas i Frankfurt och Vercel levererar appen. Båda är amerikanska företag, så uppgifter kan hanteras utanför EU. När du söker en plats eller öppnar kartan får OpenStreetMap din IP-adress och platsen du söker.</p>
    <h2>Hur länge?</h2>
    <p>Uppgifterna finns kvar tills du raderar dem. Du raderar kontot under Profil. Då försvinner även dina anmälningar och matcher du ordnar. Säkerhetskopior och loggar rensas efter en begränsad tid.</p>
    <h2>Dina rättigheter</h2>
    <p>Du kan begära ut, rätta, radera, begränsa eller flytta dina uppgifter och invända mot hur vi använder dem. Mejla oss. Du kan också klaga hos Integritetsskyddsmyndigheten, imy.se.</p>
    <h2>Åldersgräns</h2>
    <p>Du måste vara minst 18 år för att ha ett konto. Skriv inte namn på barn eller andra känsliga uppgifter i matcher.</p>
  </main>;
}
