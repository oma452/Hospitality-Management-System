import pyodbc
from config import SQL_CONNECTION_STRING

def get_connection():
    return pyodbc.connect(SQL_CONNECTION_STRING) 


