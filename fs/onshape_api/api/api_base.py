from abc import ABC, abstractmethod
import logging
from typing import Any, NotRequired, TypedDict, Unpack
import os
import http

logging.basicConfig(level=logging.INFO)

__all__ = ["Api"]


class ApiArgs(TypedDict):
    base_url: NotRequired[str]
    logging: NotRequired[bool]
    version: NotRequired[int | None]


class ApiQueryArgs(TypedDict):
    query: NotRequired[str | dict]
    headers: NotRequired[dict[str, str]]
    # Send the request without credentials (see `Api._request`)
    anonymous: NotRequired[bool]
    # With anonymous, False to raise a refusal rather than send the request again with credentials
    fallback: NotRequired[bool]
    # Return the response's bytes, unparsed, even when they're JSON (like a .json file in a blob element)
    raw: NotRequired[bool]


API_VERSION = 16
"""The Onshape API version used. fs/onshape_api/reference/openapi.json describes the current version."""


def get_api_base_args() -> ApiArgs:
    """Constructs ApiArgs from environment variables."""
    kwargs: ApiArgs = {}

    # True if API_LOGGING exists and isn't "false". Default is "false".
    logging = os.getenv("API_LOGGING")
    if logging == None:
        kwargs["logging"] = False
    else:
        kwargs["logging"] = logging.lower() == "true"

    if base_url := os.getenv("API_BASE_URL"):
        kwargs["base_url"] = base_url
    return kwargs


class Api(ABC):
    """
    Provides generic access to the Onshape REST API.

    An instance of this class may be used with any of the endpoints in the endpoints folder.

    Attributes:
        _base_url: The base url to use.
        _logging: Whether to log or not.
        _path_base: The /api/v portion of the url.
    """

    def __init__(
        self,
        base_url: str = "https://cad.onshape.com",
        logging: bool = False,
        version: int | None = API_VERSION,
    ):
        """
        Args:
            base_url: The base url to use.
            logging: Whether to enable logging.
            version: The version to use.
                If the version is None, no version is specified in the url of API calls.
                Note this does not result in using the latest version of the API automatically.
        """
        self._logging = logging
        self._base_url = base_url + "/api"
        if version:
            self._base_url += "/v{}".format(version)

    @abstractmethod
    def _request(
        self,
        method: http.HTTPMethod,
        path: str,
        query: dict | str = "",
        body: dict | str | bytes = "",
        headers: dict[str, str] = {},
        anonymous: bool = False,
        raw: bool = False,
        fallback: bool = True,
    ) -> Any:
        """
        Issues a request to Onshape.
        Args:
            method: An HTTP method.
            path: A path for the request, e.g. "documents/...".
            query: Query parameters for the request.
            body: A body for the POST request: JSON, or text or bytes (like a multipart form) whose
                Content-Type is given in headers.
            headers: Extra headers to add to the request.
            anonymous: Whether to try the request without credentials first. Onshape answers some requests
                about documents anyone with the link can open (public or link-shared) anonymously (see
                fs/onshape_api/README.md), and those don't count against the API limits of the credentials' owner.
                If the document turns out not to be, the request is made again with credentials, and later
                anonymous requests about it skip straight to that.
            fallback: With anonymous, False to raise Onshape's refusal (an ApiError with a status in
                ANONYMOUS_REFUSALS) instead of making the request again with credentials, to see whether a
                document can be opened by anyone without spending a call.
            raw: Whether to return the response's bytes rather than parse them.

        Returns:
            The response's bytes when raw; otherwise the response parsed as json, or the Response itself when
            it isn't json.

        Throws:
            ApiException: If Onshape returns an invalid response.
        """
        ...

    def get(self, path: str, **kwargs: Unpack[ApiQueryArgs]) -> Any:
        return self._request(http.HTTPMethod.GET, path=path, **kwargs)

    def post(
        self, path: str, body: dict | str | bytes = "", **kwargs: Unpack[ApiQueryArgs]
    ) -> Any:
        return self._request(http.HTTPMethod.POST, path, body=body, **kwargs)

    def delete(self, path: str, **kwargs: Unpack[ApiQueryArgs]) -> Any:
        return self._request(http.HTTPMethod.DELETE, path=path, **kwargs)
