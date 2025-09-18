from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import base64
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import jwt
from passlib.context import CryptContext
import pandas as pd
import numpy as np
import google.generativeai as genai
from sentence_transformers import SentenceTransformer
import faiss
import math
import asyncio
from functools import lru_cache

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="BlueNet API", version="1.0.0", description="AI-Powered Fisheries Management System")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "bluenet_secret_key_2025"  # In production, use environment variable
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Configure Gemini AI
GEMINI_API_KEY = "AIzaSyCtj7_BVpP20bHmFZMRaiWJLoPbPYvaEfg"
genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("gemini-1.5-flash")

# RAG System for AI Assistant
class RAGSystem:
    def __init__(self):
        self.embeddings_model = None
        self.index = None
        self.documents_data = None
        self.initialized = False

    async def initialize(self):
        if self.initialized:
            return
        
        logger.info("Initializing RAG system...")
        try:
            self.embeddings_model = SentenceTransformer('all-MiniLM-L6-v2')
            
            # Load sample documents (replace with actual documents when provided)
            sample_docs = [
                "Fishing regulations require valid licenses for commercial operations in Indian waters.",
                "Weather forecast shows calm seas for the next 3 days with wind speeds under 15 knots.",
                "New policy supports sustainable fishing practices and marine conservation.",
                "Market prices for pomfret range from ₹300-500 per kg in major mandis.",
                "Fish quality depends on proper handling, ice storage, and quick transportation.",
                "Monsoon season affects fishing operations from June to September.",
                "Overfishing leads to depletion of marine resources and ecosystem damage.",
                "GPS tracking helps in monitoring fishing vessel movements and compliance.",
                "Safety equipment including life jackets and communication devices are mandatory.",
                "Marine protected areas restrict fishing activities to preserve biodiversity."
            ]
            
            self.documents_data = [{"content": doc, "type": "regulation", "id": i} for i, doc in enumerate(sample_docs)]
            
            # Create embeddings
            embeddings = self.embeddings_model.encode([doc["content"] for doc in self.documents_data])
            
            # Initialize FAISS index
            self.index = faiss.IndexFlatL2(embeddings.shape[1])
            self.index.add(embeddings.astype('float32'))
            
            self.initialized = True
            logger.info("RAG system initialized successfully!")
            
        except Exception as e:
            logger.error(f"Error initializing RAG system: {e}")
            self.initialized = False

    def retrieve_context(self, query: str, k: int = 3) -> List[Dict]:
        if not self.initialized:
            return []
        
        try:
            query_embedding = self.embeddings_model.encode([query])
            distances, indices = self.index.search(query_embedding.astype('float32'), k)
            
            results = []
            for i, (dist, idx) in enumerate(zip(distances[0], indices[0])):
                if idx < len(self.documents_data):
                    results.append({
                        "content": self.documents_data[idx]["content"],
                        "type": self.documents_data[idx]["type"],
                        "score": float(dist),
                        "rank": i + 1
                    })
            return results
        except Exception as e:
            logger.error(f"Error retrieving context: {e}")
            return []

# Initialize RAG system
rag_system = RAGSystem()

# Pydantic Models
class UserRole(str):
    FISHERMAN = "fisherman"
    POLICYMAKER = "policymaker"

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    role: str
    full_name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    role: str
    full_name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: Dict[str, Any]

class CatchLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    fish_species: str
    quantity: float
    weight: float
    location: Dict[str, float]  # {"lat": float, "lon": float}
    photo_base64: Optional[str] = None
    compliance_status: str = "pending"  # pending, compliant, violation
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    market_recommendation: Optional[Dict] = None

class Alert(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # weather, boundary, safety, market
    title: str
    message: str
    severity: str = "medium"  # low, medium, high, critical
    location: Optional[Dict[str, float]] = None
    active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: Optional[datetime] = None

class Journey(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    start_location: Dict[str, float]
    current_location: Optional[Dict[str, float]] = None
    destination: Optional[Dict[str, float]] = None
    start_time: datetime = Field(default_factory=datetime.utcnow)
    end_time: Optional[datetime] = None
    fuel_consumed: float = 0.0
    distance_traveled: float = 0.0
    status: str = "active"  # active, completed, emergency
    geofence_violations: List[Dict] = []

class AIQuery(BaseModel):
    query: str
    user_id: str
    context: Optional[Dict] = None

class MarketPriceQuery(BaseModel):
    fish_species: str
    port: str
    quantity: float

class FishForecastQuery(BaseModel):
    location: Dict[str, float]
    date: Optional[str] = None

# Utility Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Could not validate credentials")
        
        user = await db.users.find_one({"username": username})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance between two points using Haversine formula"""
    R = 6371  # Earth's radius in kilometers
    
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    
    return R * c

def estimate_fuel_consumption(distance_km: float, vessel_type: str = "small_boat") -> float:
    """Estimate fuel consumption based on distance and vessel type"""
    fuel_rates = {
        "small_boat": 2.5,  # liters per km
        "medium_boat": 4.0,
        "large_boat": 6.5
    }
    return distance_km * fuel_rates.get(vessel_type, 2.5)

# Authentication Routes
@api_router.post("/auth/register", response_model=Dict[str, str])
async def register_user(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({
        "$or": [{"username": user_data.username}, {"email": user_data.email}]
    })
    
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already registered")
    
    # Hash password and create user
    hashed_password = hash_password(user_data.password)
    user_dict = user_data.dict()
    user_dict.pop("password")
    user_dict["password_hash"] = hashed_password
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.utcnow()
    user_dict["is_active"] = True
    
    # Insert directly to DB to preserve password_hash
    await db.users.insert_one(user_dict)
    
    return {"message": "User registered successfully", "user_id": user_dict["id"]}

@api_router.post("/auth/login", response_model=Token)
async def login_user(login_data: UserLogin):
    user_doc = await db.users.find_one({"username": login_data.username})
    
    if not user_doc or not verify_password(login_data.password, user_doc.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user_doc["username"]})
    user_data = {k: v for k, v in user_doc.items() if k not in ["password_hash", "_id"]}
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_data
    }

# User Profile Routes
@api_router.get("/users/profile", response_model=User)
async def get_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.put("/users/profile", response_model=Dict[str, str])
async def update_user_profile(
    updates: Dict[str, Any],
    current_user: User = Depends(get_current_user)
):
    allowed_fields = {"full_name", "phone", "location", "email"}
    filtered_updates = {k: v for k, v in updates.items() if k in allowed_fields}
    
    if filtered_updates:
        await db.users.update_one(
            {"id": current_user.id},
            {"$set": filtered_updates}
        )
    
    return {"message": "Profile updated successfully"}

# Fish Forecasting Route
@api_router.post("/fish-forecast")
async def get_fish_forecast(
    query: FishForecastQuery,
    current_user: User = Depends(get_current_user)
):
    # AI-powered fish forecasting (placeholder implementation)
    try:
        lat, lon = query.location["lat"], query.location["lon"]
        date_str = query.date or datetime.now().strftime("%Y-%m-%d")
        
        prompt = f"""
        As a marine biology expert, provide a fish forecasting report for location {lat}°N, {lon}°E on {date_str}.
        
        Include:
        1. Best fishing zones (as coordinates with score 0-10)
        2. Recommended fish species to target
        3. Optimal fishing times
        4. Weather considerations
        5. Go/No-Go recommendation
        
        Format as JSON with clear structure.
        """
        
        response = model.generate_content(prompt)
        
        # Mock structured response if AI fails
        forecast_data = {
            "location": {"lat": lat, "lon": lon},
            "date": date_str,
            "fishing_zones": [
                {"lat": lat + 0.01, "lon": lon + 0.01, "score": 8.5, "species": ["Pomfret", "Tuna"]},
                {"lat": lat - 0.02, "lon": lon + 0.03, "score": 7.2, "species": ["Sardine", "Mackerel"]},
                {"lat": lat + 0.03, "lon": lon - 0.01, "score": 6.8, "species": ["Kingfish", "Snapper"]}
            ],
            "recommendation": "GO",
            "optimal_times": ["05:00-08:00", "17:00-20:00"],
            "weather_status": "Favorable",
            "ai_response": response.text if response else "AI service temporarily unavailable"
        }
        
        return forecast_data
        
    except Exception as e:
        logger.error(f"Fish forecast error: {e}")
        return {
            "error": "Fish forecasting service temporarily unavailable",
            "location": query.location,
            "date": query.date or datetime.now().strftime("%Y-%m-%d")
        }

# Market Price Prediction Route
@api_router.post("/market-price")
async def predict_market_price(
    query: MarketPriceQuery,
    current_user: User = Depends(get_current_user)
):
    try:
        # Simulate market price prediction using demo data
        # In production, this would use the uploaded mandi_price.csv and trained model
        
        mock_mandis = [
            {
                "mandi_name": "Sassoon Dock, Mumbai",
                "distance_km": 15.2,
                "mandi_price_inr_per_kg": 420,
                "transport_cost_inr_per_kg": 38,
                "predicted_net_price_inr_per_kg": 382,
                "state": "Maharashtra"
            },
            {
                "mandi_name": "Kasimedu, Chennai", 
                "distance_km": 22.8,
                "mandi_price_inr_per_kg": 395,
                "transport_cost_inr_per_kg": 57,
                "predicted_net_price_inr_per_kg": 338,
                "state": "Tamil Nadu"
            },
            {
                "mandi_name": "Thoppumpady, Kochi",
                "distance_km": 8.5,
                "mandi_price_inr_per_kg": 380,
                "transport_cost_inr_per_kg": 21,
                "predicted_net_price_inr_per_kg": 359,
                "state": "Kerala"
            }
        ]
        
        # Sort by best net price
        best_mandis = sorted(mock_mandis, key=lambda x: x["predicted_net_price_inr_per_kg"], reverse=True)
        
        return {
            "fish_species": query.fish_species,
            "port": query.port,
            "quantity": query.quantity,
            "recommendations": best_mandis,
            "best_mandi": best_mandis[0],
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Market price prediction error: {e}")
        return {"error": "Market price service temporarily unavailable"}

# Catch Logging Route
@api_router.post("/catch-log", response_model=Dict[str, Any])
async def log_catch(
    catch_data: CatchLog,
    current_user: User = Depends(get_current_user)
):
    try:
        catch_data.user_id = current_user.id
        
        # Simulate compliance check (in production, use uploaded .pt model)
        compliance_status = "compliant" if catch_data.weight < 50 else "violation"
        catch_data.compliance_status = compliance_status
        
        # Get market recommendation
        if catch_data.fish_species and catch_data.location:
            market_rec = await predict_market_price(
                MarketPriceQuery(
                    fish_species=catch_data.fish_species,
                    port="current_location",
                    quantity=catch_data.weight
                ),
                current_user
            )
            catch_data.market_recommendation = market_rec.get("best_mandi")
        
        # Save to database
        result = await db.catch_logs.insert_one(catch_data.dict())
        
        return {
            "message": "Catch logged successfully",
            "catch_id": catch_data.id,
            "compliance_status": compliance_status,
            "market_recommendation": catch_data.market_recommendation
        }
        
    except Exception as e:
        logger.error(f"Catch logging error: {e}")
        raise HTTPException(status_code=500, detail="Failed to log catch")

# AI Assistant Route
@api_router.post("/assistant")
async def chat_with_ai(
    query: AIQuery,
    current_user: User = Depends(get_current_user)
):
    try:
        if not rag_system.initialized:
            await rag_system.initialize()
        
        # Retrieve relevant context
        context_results = rag_system.retrieve_context(query.query, k=3)
        context_text = "\n".join([doc["content"] for doc in context_results])
        
        # Create enhanced prompt with context
        prompt = f"""
        You are BlueNet AI Assistant, an expert in fisheries, marine regulations, and fishing practices.
        
        Context from knowledge base:
        {context_text}
        
        User Question: {query.query}
        User Role: {current_user.role}
        
        Instructions:
        - Provide accurate, practical advice for fishermen and policymakers
        - Use the provided context when relevant
        - Be concise and actionable
        - Include safety considerations when appropriate
        
        Answer:
        """
        
        response = model.generate_content(prompt)
        
        # Generate follow-up questions
        follow_up_questions = [
            "What are the current fishing regulations?",
            "How do weather conditions affect fishing?",
            "What are the best markets for my catch?",
            "How can I improve fishing sustainability?"
        ]
        
        return {
            "answer": response.text if response else "AI assistant temporarily unavailable",
            "context_used": context_results,
            "follow_up_questions": follow_up_questions[:3],
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"AI assistant error: {e}")
        return {
            "answer": "I'm sorry, I'm having trouble processing your request right now. Please try again later.",
            "error": str(e)
        }

# Journey Tracking Routes
@api_router.post("/journey/start")
async def start_journey(
    start_location: Dict[str, float],
    current_user: User = Depends(get_current_user)
):
    journey = Journey(
        user_id=current_user.id,
        start_location=start_location,
        current_location=start_location
    )
    
    await db.journeys.insert_one(journey.dict())
    
    return {
        "message": "Journey started",
        "journey_id": journey.id,
        "start_time": journey.start_time.isoformat()
    }

@api_router.put("/journey/{journey_id}/update")
async def update_journey(
    journey_id: str,
    current_location: Dict[str, float],
    current_user: User = Depends(get_current_user)
):
    journey = await db.journeys.find_one({"id": journey_id, "user_id": current_user.id})
    
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    
    # Calculate distance and fuel consumption
    if journey.get("current_location"):
        old_lat, old_lon = journey["current_location"]["lat"], journey["current_location"]["lon"]
        new_lat, new_lon = current_location["lat"], current_location["lon"]
        
        distance_increment = calculate_distance(old_lat, old_lon, new_lat, new_lon)
        fuel_increment = estimate_fuel_consumption(distance_increment)
        
        new_distance = journey.get("distance_traveled", 0) + distance_increment
        new_fuel = journey.get("fuel_consumed", 0) + fuel_increment
    else:
        new_distance = journey.get("distance_traveled", 0)
        new_fuel = journey.get("fuel_consumed", 0)
    
    # Update journey
    await db.journeys.update_one(
        {"id": journey_id},
        {"$set": {
            "current_location": current_location,
            "distance_traveled": new_distance,
            "fuel_consumed": new_fuel
        }}
    )
    
    return {
        "message": "Journey updated",
        "distance_traveled": new_distance,
        "fuel_consumed": new_fuel
    }

@api_router.post("/journey/{journey_id}/end")
async def end_journey(
    journey_id: str,
    current_user: User = Depends(get_current_user)
):
    await db.journeys.update_one(
        {"id": journey_id, "user_id": current_user.id},
        {"$set": {
            "end_time": datetime.utcnow(),
            "status": "completed"
        }}
    )
    
    return {"message": "Journey completed"}

# Alerts Routes
@api_router.get("/alerts")
async def get_alerts(
    active_only: bool = True,
    current_user: User = Depends(get_current_user)
):
    query = {"active": True} if active_only else {}
    alerts = await db.alerts.find(query).sort("created_at", -1).to_list(50)
    
    return [Alert(**alert) for alert in alerts]

@api_router.post("/alerts", response_model=Dict[str, str])
async def create_alert(
    alert_data: Alert,
    current_user: User = Depends(get_current_user)
):
    # Only policymakers can create alerts
    if current_user.role != UserRole.POLICYMAKER:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    
    await db.alerts.insert_one(alert_data.dict())
    return {"message": "Alert created successfully", "alert_id": alert_data.id}

# Dashboard Data Routes
@api_router.get("/dashboard/fisherman")
async def get_fisherman_dashboard(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.FISHERMAN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get recent catches
    recent_catches = await db.catch_logs.find(
        {"user_id": current_user.id}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    # Get active journey
    active_journey = await db.journeys.find_one(
        {"user_id": current_user.id, "status": "active"}
    )
    
    # Get active alerts
    active_alerts = await db.alerts.find({"active": True}).limit(5).to_list(5)
    
    return {
        "user": current_user,
        "recent_catches": recent_catches,
        "active_journey": active_journey,
        "active_alerts": active_alerts,
        "dashboard_type": "fisherman"
    }

@api_router.get("/dashboard/policymaker")
async def get_policymaker_dashboard(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.POLICYMAKER:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get compliance statistics
    total_catches = await db.catch_logs.count_documents({})
    compliant_catches = await db.catch_logs.count_documents({"compliance_status": "compliant"})
    violations = await db.catch_logs.count_documents({"compliance_status": "violation"})
    
    # Get recent violations
    recent_violations = await db.catch_logs.find(
        {"compliance_status": "violation"}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    # Get active fishermen
    active_fishermen = await db.users.count_documents({
        "role": UserRole.FISHERMAN,
        "is_active": True
    })
    
    # Get active journeys
    active_journeys = await db.journeys.count_documents({"status": "active"})
    
    return {
        "user": current_user,
        "compliance_stats": {
            "total_catches": total_catches,
            "compliant_catches": compliant_catches,
            "violations": violations,
            "compliance_rate": (compliant_catches / total_catches * 100) if total_catches > 0 else 0
        },
        "recent_violations": recent_violations,
        "active_fishermen": active_fishermen,
        "active_journeys": active_journeys,
        "dashboard_type": "policymaker"
    }

# Model Upload Route
@api_router.post("/models/upload")
async def upload_model(
    file: UploadFile = File(...),
    model_type: str = "fish_classification",
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.POLICYMAKER:
        raise HTTPException(status_code=403, detail="Only policymakers can upload models")
    
    try:
        # Save uploaded model file
        file_content = await file.read()
        file_path = f"/tmp/{model_type}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pt"
        
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        # Store model metadata in database
        model_info = {
            "id": str(uuid.uuid4()),
            "filename": file.filename,
            "model_type": model_type,
            "file_path": file_path,
            "uploaded_by": current_user.id,
            "upload_time": datetime.utcnow(),
            "status": "active"
        }
        
        await db.models.insert_one(model_info)
        
        return {
            "message": f"{model_type} model uploaded successfully",
            "model_id": model_info["id"],
            "filename": file.filename
        }
        
    except Exception as e:
        logger.error(f"Model upload error: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload model")

# Geofencing Route
@api_router.post("/geofencing/check")
async def check_geofencing(
    location: Dict[str, float],
    current_user: User = Depends(get_current_user)
):
    """Check if current location violates geofencing boundaries"""
    try:
        lat, lon = location["lat"], location["lon"]
        
        # Simplified boundary check (Indian maritime boundary)
        # In production, use proper geospatial queries
        is_inside_boundary = True
        
        # Mock boundary check - Consider coordinates outside this range as violations
        if lat > 24.0 or lon < 68.0:  # Simplified Pakistan maritime boundary
            is_inside_boundary = False
        
        violation_info = None
        if not is_inside_boundary:
            violation_info = {
                "type": "boundary_violation",
                "message": "Vessel has crossed into restricted waters",
                "severity": "critical",
                "action_required": "Return to Indian waters immediately"
            }
            
            # Log violation
            await db.geofence_violations.insert_one({
                "user_id": current_user.id,
                "location": location,
                "timestamp": datetime.utcnow(),
                "violation_type": "boundary_crossing"
            })
        
        return {
            "inside_boundary": is_inside_boundary,
            "location": location,
            "violation": violation_info,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Geofencing check error: {e}")
        return {"error": "Geofencing service unavailable"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging  
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    logger.info("BlueNet API starting up...")
    await rag_system.initialize()
    logger.info("BlueNet API ready!")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
