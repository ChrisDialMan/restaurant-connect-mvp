# "Anmod om betaling" – Arkitektur, Disclaimers og Juridiske Opmærksomhedspunkter

## 1. Ren mellemmandsmodel
Platformen modtager, opbevarer, overfører eller verificerer **aldrig** penge:
1. Vagten markeres som **gennemført**.
2. Medarbejderen opretter en betalingsanmodning med det beløb, parterne selv har aftalt (kun oplysning), sit 8-cifrede nummer og udtrykkeligt samtykke.
3. Restauranten ser beløb og nummer med **kopiknapper**, overfører pengene direkte uden om platformen og klikker *"Jeg har overført beløbet"*.
4. Medarbejderen tjekker sin egen app/bank og klikker *"Jeg har modtaget pengene"*.
5. Ved uenighed kan begge parter markere `uenighed` med årsag; begge parter skal markere uenigheden som løst, før status går tilbage. Alle skift logges i `payment_request_audit`.

## 2. Intet forudfyldt P2P deep link
Der findes **intet officielt dokumenteret deep link** fra Vipps MobilePay, der åbner den private app med beløb og modtager udfyldt på forhånd. Udokumenterede formater som `mobilepay://send?...` kan bryde uden varsel og bruges derfor **ikke**. I stedet bruger vi kopiknapper til nummer og beløb.

## 3. Navneskift: MobilePay bliver til Vipps (12. januar 2027)
MobilePay skifter officielt navn til **Vipps** den 12. januar 2027 ([mobilepay.dk/news/mobilepay-bliver-til-vipps](https://mobilepay.dk/news/mobilepay-bliver-til-vipps)).
- Hele navngivningen styres fra **én konstant**: `PAYMENT_BRAND` i `packages/shared/src/branding.ts`.
- Når datoen nås, ændres `PAYMENT_BRAND.name` fra `"MobilePay"` til `"Vipps"`.

## 4. Vigtigt juridisk opmærksomhedspunkt (Vipps MobilePay § 4.4)
Ifølge [Vipps MobilePays forbrugerbetingelser, afsnit 4.4](https://vippsmobilepay.com/terms-and-conditions/dk/private-user) må den private MobilePay/Vipps-app **ikke bruges erhvervsmæssigt**.
- Hvis en restaurant udbetaler løn eller afregner via en privat MobilePay-konto, kan det være i strid med Vipps MobilePays vilkår.
- **Anbefaling før lancering:** Afklar modellen med en advokat og Vipps MobilePay. Almindelig **løn** bør altid køre gennem restaurantens lønsystem (A-skat, ATP, feriepenge) eller bankoverførsel, mens "Anmod om betaling" tydeligt skal afgrænses til tilladte tilfælde (fx aftalte udlæg eller freelancer-afregning, hvor vilkårene tillader det).
