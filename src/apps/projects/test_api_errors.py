"""Error responses from the demo APIs must not expose exception details.

Each test makes a library call fail with a message that stands in for
internal detail (a file path, a setting) and checks that the response is
still useful but never contains that message.
"""

from typing import Any
from unittest.mock import MagicMock, patch

import numpy as np
import pandas as pd
import pytest
from rest_framework.test import APIClient

INTERNAL = "internal detail: /srv/app/src/apps/base_app/settings.py line 22"


@pytest.fixture
def client() -> APIClient:
    return APIClient()


def body(response: Any) -> str:
    return response.content.decode()


@patch("src.apps.projects.api.stock_data.yf.Ticker", side_effect=RuntimeError(INTERNAL))
def test_quote_failure_hides_the_exception(
    _ticker: MagicMock, client: APIClient
) -> None:
    response = client.get("/api/stocks/quote/", {"symbol": "aapl"})

    assert response.status_code == 500
    assert INTERNAL not in body(response)
    assert "AAPL" in response.json()["error"]


@patch("src.apps.projects.api.stock_data.yf.Ticker", side_effect=RuntimeError(INTERNAL))
def test_history_failure_hides_the_exception(
    _ticker: MagicMock, client: APIClient
) -> None:
    response = client.get("/api/stocks/history/", {"symbol": "AAPL"})

    assert response.status_code == 500
    assert INTERNAL not in body(response)
    assert "AAPL" in response.json()["error"]


@patch("src.apps.projects.api.stock_data.yf.Ticker", side_effect=RuntimeError(INTERNAL))
def test_quotes_failure_hides_the_exception(
    _ticker: MagicMock, client: APIClient
) -> None:
    response = client.post("/api/stocks/quotes/", {"symbols": ["AAPL"]}, format="json")

    assert response.status_code == 200
    assert INTERNAL not in body(response)
    assert response.json()["quotes"]["AAPL"]["error"]


@patch(
    "src.apps.projects.api.linear_regression.calculate_linear_regression",
    side_effect=RuntimeError(INTERNAL),
)
def test_linear_regression_failure_hides_the_exception(
    _calculate: MagicMock, client: APIClient
) -> None:
    response = client.post(
        "/api/linear-regression/calculate/",
        {"x": [1, 2, 3, 4], "y": [2, 4, 6, 8]},
        format="json",
    )

    assert response.status_code == 500
    assert INTERNAL not in body(response)
    assert response.json()["error"]


@patch(
    "src.apps.projects.api.kmeans.calculate_kmeans",
    side_effect=RuntimeError(INTERNAL),
)
def test_kmeans_failure_hides_the_exception(
    _calculate: MagicMock, client: APIClient
) -> None:
    response = client.post(
        "/api/kmeans/calculate/",
        {"points": [[1, 2], [3, 4], [5, 6], [7, 8]], "k": 2},
        format="json",
    )

    assert response.status_code == 500
    assert INTERNAL not in body(response)
    assert response.json()["error"]


def price_history(days: int = 200) -> pd.DataFrame:
    """A smooth, positive price series with the columns yfinance returns."""
    close = 100 + np.sin(np.arange(days) / 7) * 5 + np.arange(days) * 0.1
    return pd.DataFrame(
        {
            "Open": close,
            "High": close + 1,
            "Low": close - 1,
            "Close": close,
            "Volume": np.full(days, 1_000_000),
        },
        index=pd.date_range("2025-01-01", periods=days, freq="D"),
    )


def ticker_with_history() -> MagicMock:
    ticker = MagicMock()
    ticker.history.return_value = price_history()
    return ticker


@patch("statsmodels.tsa.arima.model.ARIMA", side_effect=RuntimeError(INTERNAL))
@patch("yfinance.Ticker")
def test_model_failure_is_a_clear_400_without_the_exception(
    ticker: MagicMock, _arima: MagicMock, client: APIClient
) -> None:
    ticker.return_value = ticker_with_history()

    response = client.post(
        "/api/stocks/predict/",
        {"symbol": "AAPL", "model": "arima", "forecast_horizon": 5},
        format="json",
    )

    assert response.status_code == 400
    assert INTERNAL not in body(response)
    assert "ARIMA" in response.json()["error"]


@patch("yfinance.Ticker", side_effect=RuntimeError(INTERNAL))
def test_prediction_failure_hides_the_exception(
    _ticker: MagicMock, client: APIClient
) -> None:
    response = client.post(
        "/api/stocks/predict/",
        {"symbol": "AAPL", "model": "arima", "forecast_horizon": 5},
        format="json",
    )

    assert response.status_code == 500
    assert INTERNAL not in body(response)
    assert response.json()["error"]


@patch("yfinance.Ticker")
def test_successful_prediction_still_works(
    ticker: MagicMock, client: APIClient
) -> None:
    ticker.return_value = ticker_with_history()

    response = client.post(
        "/api/stocks/predict/",
        {"symbol": "AAPL", "model": "arima", "forecast_horizon": 5},
        format="json",
    )

    assert response.status_code == 200
    assert len(response.json()["predictions"]) == 5
