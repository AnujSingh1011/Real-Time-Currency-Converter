const amountInput = document.getElementById('amount');
const fromCurrency = document.getElementById('from-currency');
const toCurrency = document.getElementById('to-currency');
const resultDisplay = document.getElementById('result');
const rateDisplay = document.getElementById('rate');
const getRateBtn = document.getElementById('get-rate-btn');
const swapIcon = document.querySelector('.swap-icon');
const fromFlag = document.getElementById('from-flag');
const toFlag = document.getElementById('to-flag');

// Default currencies
let fromCurr = 'USD';
let toCurr = 'INR';

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    fetchCurrencies();
});

// Fetch all available currencies
// Fetch all available currencies
async function fetchCurrencies() {
    try {
        // Using a different API that supports more currencies including AED
        const response = await fetch('https://latest.currency-api.pages.dev/v1/currencies.json');
        const data = await response.json();

        // The API returns lowercase codes, we need to uppercase them for consistency
        // Format: { "aed": "Emirati Dirham", "usd": "United States Dollar", ... }
        // We need to filter out the date/meta keys if any, but this API is clean usually.
        // Actually this API returns keys as currency codes directly.

        // Let's standardise the data object to { "USD": "United States Dollar", ... }
        const formattedData = {};
        for (const [key, value] of Object.entries(data)) {
            // detailed check: valid 3 letter codes only to avoid meta fields if they exist
            if (key.length === 3 && value) {
                formattedData[key.toUpperCase()] = value;
            }
        }

        populateSelect(fromCurrency, formattedData, fromCurr);
        populateSelect(toCurrency, formattedData, toCurr);

        updateFlags();
    } catch (error) {
        console.error('Error fetching currencies:', error);
        alert('Failed to load currencies. Please check your internet connection.');
    }
}

// Populate Select Dropdowns
function populateSelect(selectElement, data, defaultCode) {
    selectElement.innerHTML = '';

    // Sort currencies alphabetically by code
    const sortedCodes = Object.keys(data).sort();

    for (const code of sortedCodes) {
        const name = data[code];
        const option = document.createElement('option');
        option.value = code;
        option.textContent = `${code} - ${name}`;
        if (code === defaultCode) option.selected = true;
        selectElement.appendChild(option);
    }

    // Add event listener for flag update
    selectElement.addEventListener('change', (e) => {
        updateFlags();
        getExchangeRate();
    });
}

// Update Flags based on selection
function updateFlags() {
    const fromCode = fromCurrency.value;
    const toCode = toCurrency.value;

    // Getting Country Code from Currency Code (Basic Heuristic: First 2 letters)
    // Works for USD->US, INR->IN, AUD->AU. 
    // Exceptions like EUR need handling, or we accept EU flag. FlagsAPI handles checks gracefully usually.
    // Ideally we would have a Currency->Country map, but for "maximum countries" generic slicing is a good fallback.

    // Detailed mapping for common edge cases can be added here if needed.
    let fromCountry = fromCode.slice(0, 2);
    let toCountry = toCode.slice(0, 2);

    if (fromCode === 'EUR') fromCountry = 'EU';
    if (toCode === 'EUR') toCountry = 'EU';
    if (fromCode === 'GBP') fromCountry = 'GB'; // Great Britain
    if (toCode === 'GBP') toCountry = 'GB';

    // AED -> AE (United Arab Emirates) - Handled correctly by slice(0,2)
    // KWD -> KW (Kuwait) - Handled correctly
    // OMR -> OM (Oman) - Handled correctly


    fromFlag.src = `https://flagsapi.com/${fromCountry}/flat/64.png`;
    toFlag.src = `https://flagsapi.com/${toCountry}/flat/64.png`;
}

// Fetch Exchange Rate logic
async function getExchangeRate() {
    const amount = amountInput.value || 1;
    const from = fromCurrency.value;
    const to = toCurrency.value;

    if (amount <= 0) {
        resultDisplay.textContent = "0.00";
        return;
    }

    // Showing Loading state
    resultDisplay.innerText = "Getting rate...";

    try {
        // Using Exchangerate-API which supports AED and is free (rate limited but generous)
        let url = `https://api.exchangerate-api.com/v4/latest/${from}`;
        const response = await fetch(url);
        const data = await response.json();

        const rate = data.rates[to];

        if (!rate) {
            resultDisplay.innerText = "Exchange rate not found";
            return;
        }

        // Format using Intl for currency symbol
        const formatter = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: to
        });

        // Calculate total
        const totalAmount = rate * amount;

        resultDisplay.textContent = formatter.format(totalAmount);

        // Update single unit rate display
        const unitRate = rate;
        rateDisplay.textContent = unitRate.toFixed(4);

    } catch (error) {
        console.error('Error fetching rate:', error);
        resultDisplay.innerText = "Error";
    }
}

// Swap Currencies
swapIcon.addEventListener('click', () => {
    const temp = fromCurrency.value;
    fromCurrency.value = toCurrency.value;
    toCurrency.value = temp;

    updateFlags();
    getExchangeRate();
});

// Button Click
getRateBtn.addEventListener('click', (e) => {
    e.preventDefault(); // Prevent form submit if inside form
    getExchangeRate();
});

// Also update on amount change? User usually expects button press, but we can do debounced input.
// For now, let's stick to Button press as per standard flows, but add enter key support.
amountInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        getExchangeRate();
    }
});
