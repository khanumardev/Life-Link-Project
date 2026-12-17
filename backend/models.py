from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Donor(db.Model):
    __tablename__ = 'donors'
    
    id = db.Column(db.Integer, primary_key=True)
    donor_id = db.Column(db.String(50), unique=True, nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    blood_group = db.Column(db.String(5), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    contact = db.Column(db.String(20), nullable=False)
    available = db.Column(db.Boolean, default=True)
    last_donation_date = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def days_until_eligible(self):
        if self.last_donation_date is None:
            return 0
        from datetime import datetime, timedelta
        next_eligible = self.last_donation_date + timedelta(days=90)
        remaining = (next_eligible - datetime.utcnow()).days
        return max(0, remaining)
    
    def is_eligible(self):
        return self.days_until_eligible() == 0
    
    def to_dict(self):
        return {
            'id': self.donor_id,
            'fullName': self.full_name,
            'bloodGroup': self.blood_group,
            'address': self.address,
            'contact': self.contact,
            'available': self.available,
            'lastDonationDate': self.last_donation_date.isoformat() if self.last_donation_date else None,
            'isEligible': self.is_eligible(),
            'daysUntilEligible': self.days_until_eligible(),
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<Donor {self.full_name}>'

class BloodRequest(db.Model):
    __tablename__ = 'blood_requests'
    
    id = db.Column(db.Integer, primary_key=True)
    request_id = db.Column(db.String(50), unique=True, nullable=False)
    required_blood_group = db.Column(db.String(5), nullable=False)
    quantity = db.Column(db.String(50), nullable=False)
    hospital = db.Column(db.String(200), nullable=False)
    location = db.Column(db.String(100), nullable=False)
    contact = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default='pending')
    urgency = db.Column(db.String(20), default='normal', nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.request_id,
            'requiredBloodGroup': self.required_blood_group,
            'quantity': self.quantity,
            'hospital': self.hospital,
            'location': self.location,
            'contact': self.contact,
            'status': self.status,
            'urgency': self.urgency,
            'timestamp': int(self.created_at.timestamp() * 1000) if self.created_at else None,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<BloodRequest {self.required_blood_group}>'

class DonationPledge(db.Model):
    __tablename__ = 'donation_pledges'
    
    id = db.Column(db.Integer, primary_key=True)
    pledge_id = db.Column(db.String(50), unique=True, nullable=False)
    request_id = db.Column(db.String(50), db.ForeignKey('blood_requests.request_id'), nullable=False)
    donor_id = db.Column(db.String(50), db.ForeignKey('donors.donor_id'), nullable=False)
    status = db.Column(db.String(20), default='pledged', nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.pledge_id,
            'requestId': self.request_id,
            'donorId': self.donor_id,
            'status': self.status,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }