"""Application Credentials: der eigene Spotify-Zugang (Client-ID und Secret)."""

from .spotify import async_get_authorization_server

__all__ = ["async_get_authorization_server"]
